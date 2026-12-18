import { expect, vi } from 'vitest'
import { randomUUID } from 'node:crypto'
import { AuditWriter, auditLossCount, Denied, SensitiveInput } from '../../dist/modules/audit/index.js'
import { NestFactory } from '@nestjs/core'
import { AppModule } from '../../dist/app.module.js'
import { actor, change, job, policies } from '../fixtures/audit.ts'

export async function auditScenarios(owner, runtime) {
  const context = await NestFactory.createApplicationContext(AppModule.register(runtime, policies), {
    logger: false, abortOnError: false,
  })
  try {
    await verifyWriter(owner, context.get(AuditWriter))
  } finally {
    await context.close()
  }
}

async function verifyWriter(owner, writer) {
  const events = async id => (await owner.query(
    'SELECT * FROM rooms.audit_events WHERE object_id = $1', [id])).rows
  const values = async () => (await owner.query('TABLE rooms.sentinel')).rows
  await owner.query('GRANT SELECT, INSERT ON rooms.sentinel TO rooms_runtime')
  const insert = db => db.query('INSERT INTO rooms.sentinel VALUES (43)')
  const related = [{...job, generatedText: 'Bearer private-marker'}, {...job, objectId: randomUUID()}]
  const other = {...job, objectId: randomUUID()}
  const notifications = []
  async function notify(event, work) {
    await writer.run(actor, event, related, work)
    notifications.push(event.explanation)
  }
  const input = {...change, after: {...change.after, title: 'private-marker', description: 'private-marker',
    nested: {password: 'private-marker'}, sessionId: 'private-marker'}}
  await Promise.all([
    notify(input, async db => {
      await insert(db)
      expect(await events(change.objectId)).toHaveLength(0)
    }),
    writer.run({kind: 'CLI'}, other, [], async () => {}),
  ])
  expect(notifications).toEqual(['Room adjusted'])
  expect(await values()).toContainEqual({value: 43})
  const [first] = await events(change.objectId)
  expect(first).toMatchObject({
    actor_kind: 'USER', actor_role: 'ADMIN', user_id: actor.userId, outcome: 'SUCCESS',
    action: change.action, object_type: 'room', occurred_at: expect.any(Date),
    explanation: change.explanation, internal_comment: change.internalComment,
    before_values: {capacity: 8}, after_values: {capacity: 12},
  })
  const batch = (await owner.query('SELECT * FROM rooms.audit_events WHERE operation_id=$1', [first.operation_id])).rows
  expect(batch).toHaveLength(3)
  expect(new Set(batch.map(row => row.event_id)).size).toBe(3)
  expect(batch).toContainEqual(expect.objectContaining({generated_text: '[REDACTED]', object_id: null}))
  expect(JSON.stringify(batch)).not.toContain('private-marker')
  const [cli] = await events(other.objectId)
  expect(cli.operation_id).not.toBe(first.operation_id)
  expect(cli).toMatchObject({actor_kind: 'CLI', user_id: null, actor_role: null})

  const before = await values()
  for (const error of [new Denied('ACCESS_DENIED'), new Error('private-marker')]) {
    const target = {...job, objectId: randomUUID()}
    let operationId
    await expect(writer.run({kind: 'ANONYMOUS'}, target, [], async db => {
      await insert(db)
      operationId = (await db.query('SELECT operation_id FROM rooms.audit_events WHERE object_id=$1', [target.objectId])).rows[0].operation_id
      throw error
    })).rejects.toBe(error)
    expect(await events(target.objectId)).toEqual([expect.objectContaining({
      actor_kind: 'ANONYMOUS', outcome: error instanceof Denied ? 'DENIED' : 'FAILURE',
      operation_id: operationId, reason_code: null, before_values: null, after_values: null,
    })])
  }

  const work = vi.fn(insert)
  await expect(writer.run(actor, undefined, [], work)).rejects.toThrow('Invalid audit data')
  const unsafe = {...change, objectId: randomUUID(), internalComment: 'Bearer private-marker'}
  await expect(notify(unsafe, work)).rejects.toThrow(SensitiveInput)
  expect(notifications).toEqual(['Room adjusted'])
  expect(await events(unsafe.objectId)).toEqual([expect.objectContaining({
    outcome: 'DENIED', explanation: null, internal_comment: null,
  })])
  const primary = {...change, objectId: randomUUID()}
  await expect(writer.run(actor, primary, [{action: 'unregistered'}], work)).rejects.toThrow('Unknown audit action')
  expect(work).not.toHaveBeenCalled()
  const last = {...job, objectId: randomUUID()}
  await owner.query(`ALTER TABLE rooms.audit_events ADD CONSTRAINT test_reject_last CHECK (object_id <> '${last.objectId}')`)
  await expect(writer.run(actor, primary, [last], work)).rejects.toThrow('Audit insert failed')
  expect(await events(last.objectId)).toHaveLength(0)
  expect((await events(primary.objectId)).map(row => row.outcome)).toEqual(['FAILURE','FAILURE'])
  expect(await values()).toEqual(before)

  const refused = {...change, objectId: randomUUID()}
  await expect(writer.run(actor, refused, [], async () => { throw new Denied('ACCESS_DENIED') })).rejects.toThrow(Denied)
  expect((await events(refused.objectId))[0].reason_code).toBe('ACCESS_DENIED')

  await owner.query('ALTER TABLE rooms.sentinel ADD UNIQUE (value) DEFERRABLE INITIALLY DEFERRED')
  const deferred = {...job, objectId: randomUUID()}
  await expect(writer.run({kind: 'SYSTEM'}, deferred, [], insert)).rejects.toMatchObject({code: '23505'})
  expect((await events(deferred.objectId)).map(row => row.outcome)).toEqual(['FAILURE'])

  const loss = auditLossCount()
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    await owner.query("ALTER TABLE rooms.audit_events ADD CONSTRAINT test_reject_attempt CHECK (outcome='SUCCESS') NOT VALID")
    for (const error of [new Denied('ACCESS_DENIED'), new Error('private-marker')]) {
      await expect(writer.run(actor, change, [], async () => { throw error })).rejects.toBe(error)
    }
    expect(auditLossCount()).toBe(loss + 2)
    expect(log.mock.calls).toEqual(Array(2).fill(['Audit attempt could not be recorded']))
  } finally {
    log.mockRestore()
  }
}
