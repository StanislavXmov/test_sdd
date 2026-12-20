import { DatabaseError, type Pool, type PoolClient } from 'pg'
import { identity, operation, success } from './audit.event'
import { Denied } from './audit.errors'
import { append } from './audit.repository'
import type { Actor, Change, Policies, Target, Operation } from './audit.types'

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

  async recordAttempt(actor: Actor, target: Target, outcome: 'DENIED' | 'FAILURE', reason?: string) {
    if (outcome !== 'DENIED' && outcome !== 'FAILURE') throw new Error('Invalid audit outcome')
    await this.attempt(operation(actor), identity(this.policies, target), outcome, reason)
  }

  private attempt(op: Operation, target: ReturnType<typeof identity>, outcome: 'DENIED' | 'FAILURE', reason?: string) {
    const code = outcome === 'DENIED' && reason && this.policies.get(target.action)?.reasons?.includes(reason)
      ? reason : undefined
    return independent(this.pool, client => append(client, op, target, outcome, code))
  }

  async run<T>(actor: Actor, primary: Change & { createsObject?: boolean }, related: readonly Change[] | Work<readonly Change[]>, work: Work<T>): Promise<T> {
    const op = operation(actor)
    const target = identity(this.policies, primary)
    // Only the validated attempt projection loses the uncommitted ID.
    if (primary.createsObject === true) delete target.objectId
    let committing = false
    try {
      const first = success(this.policies, primary)
      const project = (input: Change) => success(this.policies, input)
      const plan = typeof related === 'function' ? related : related.map(project)
      const client = await this.pool.connect()
      let discard = false
      try {
        await client.query('BEGIN')
        const tx = { query: client.query.bind(client) }
        const additional = typeof plan === 'function' ? (await plan(tx)).map(project) : plan
        for (const event of [first, ...additional]) {
          try {
            await append(client, op, event, 'SUCCESS')
          } catch {
            // PostgreSQL constraint errors can include the entire rejected row.
            throw new Error('Audit insert failed')
          }
        }
        const result = await work(tx)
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
      await this.attempt(op, target, denied ? 'DENIED' : 'FAILURE', denied ? error.code : undefined)
      throw error
    }
  }
}
