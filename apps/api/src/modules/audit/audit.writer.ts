import { DatabaseError, type Pool, type PoolClient } from 'pg'
import { identity, operation, success } from './audit.event'
import { Denied } from './audit.errors'
import { append } from './audit.repository'
import type { Actor, Change, Policies } from './audit.types'

type Work<T> = (transaction: Pick<PoolClient, 'query'>) => Promise<T>
type Connections = Pick<Pool, 'connect'>

let losses = 0
export function auditLossCount() {
  return losses
}

// Bound acquisition and insertion together. A late checkout must never write.
async function independent(pool: Connections, write: (client: PoolClient) => Promise<unknown>) {
  let client: PoolClient | undefined
  let expired = false
  let timer: NodeJS.Timeout | undefined
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      expired = true
      reject(new Error('Audit timeout'))
    }, 2000)
  })
  const attempt = Promise.resolve().then(() => pool.connect()).then(connection => {
    if (expired) return connection.release()
    client = connection
    return write(connection)
  })
  try {
    await Promise.race([attempt, deadline])
  } catch {
    losses++
    console.error('Audit attempt could not be recorded')
  } finally {
    clearTimeout(timer)
    client?.release(expired)
  }
}

export class AuditWriter {
  constructor(private readonly pool: Connections, private readonly policies: Policies) {}

  async run<T>(actor: Actor, primary: Change, related: readonly Change[], work: Work<T>): Promise<T> {
    const op = operation(actor)
    const target = identity(this.policies, primary)
    let committing = false
    try {
      const events = [primary, ...related].map(input => success(this.policies, input))
      const client = await this.pool.connect()
      let discard = false
      try {
        await client.query('BEGIN')
        for (const event of events) {
          try {
            await append(client, op, event, 'SUCCESS')
          } catch {
            // PostgreSQL constraint errors can include the entire rejected row.
            throw new Error('Audit insert failed')
          }
        }
        const result = await work({ query: client.query.bind(client) })
        committing = true
        const commit = await client.query('COMMIT')
        if (commit.command !== 'COMMIT') {
          committing = false
          throw new Error('Transaction rolled back')
        }
        return result
      } catch (error) {
        discard = true
        if (!committing) {
          try {
            await client.query('ROLLBACK')
            discard = false
          } catch {
            // Discard the connection without replacing the original error.
          }
        }
        throw error
      } finally {
        client.release(discard)
      }
    } catch (error) {
      // A lost COMMIT response is ambiguous. Never claim a confirmed failure.
      if (committing && !(error instanceof DatabaseError && error.severity === 'ERROR')) throw error
      const denied = error instanceof Denied
      const code = denied && error.code && this.policies.get(target.action)?.reasons?.includes(error.code)
        ? error.code : undefined
      await independent(this.pool, client =>
        append(client, op, target, denied ? 'DENIED' : 'FAILURE', code))
      throw error
    }
  }
}
