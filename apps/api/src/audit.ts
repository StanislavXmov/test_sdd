import { DatabaseError, type Pool, type PoolClient } from 'pg'
import {
  Denied, identity, operation, success,
  type Actor, type Change, type Operation, type Outcome, type Policies,
} from './audit-event'
export { Denied, SensitiveInput } from './audit-event'

type Event = ReturnType<typeof identity> & Partial<ReturnType<typeof success>>
type Work<T> = (transaction: Pick<PoolClient, 'query'>) => Promise<T>

function append(client: PoolClient, op: Operation, event: Event, outcome: Outcome, reason?: string) {
  const user = op.actor.kind === 'USER' ? op.actor : undefined
  return client.query(`INSERT INTO rooms.audit_events
    (operation_id, actor_kind, user_id, actor_role, action, object_type, object_id,
     outcome, reason_code, explanation, internal_comment, generated_text, before_values, after_values)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
  [op.id, op.actor.kind, user?.userId, user?.role, event.action, event.objectType,
    event.objectId, outcome, reason, event.explanation, event.internalComment,
    event.generatedText, event.before, event.after])
}

let losses = 0
export function auditLossCount() {
  return losses
}

// Bound acquisition and insertion together. A late checkout must never write.
async function independent(pool: Pool, write: (client: PoolClient) => Promise<unknown>) {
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
  constructor(private readonly pool: Pool, private readonly policies: Policies) {}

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
