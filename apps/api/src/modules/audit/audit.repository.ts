import type { PoolClient } from 'pg'
import type { identity, success } from './audit.event'
import type { Operation, Outcome } from './audit.types'

type Event = ReturnType<typeof identity> & Partial<ReturnType<typeof success>>

export function append(client: PoolClient, op: Operation, event: Event, outcome: Outcome, reason?: string) {
  const user = op.actor.kind === 'USER' ? op.actor : undefined
  return client.query(`INSERT INTO rooms.audit_events
    (operation_id, actor_kind, user_id, actor_role, action, object_type, object_id,
     outcome, reason_code, explanation, internal_comment, generated_text, before_values, after_values)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
  [op.id, op.actor.kind, user?.userId, user?.role, event.action, event.objectType,
    event.objectId, outcome, reason, event.explanation, event.internalComment,
    event.generatedText, event.before, event.after])
}
