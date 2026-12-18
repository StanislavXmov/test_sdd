import { expect, test, vi } from 'vitest'
import { AuditWriter, auditLossCount } from '../dist/audit.js'
import { operation, success, SensitiveInput } from '../dist/audit-event.js'
import { actor, change, job, policies } from './audit-fixtures.mjs'

test('actor snapshots and inconsistent identities', () => {
  const user = {...actor}
  const first = operation(user)
  user.role = 'EMPLOYEE'
  expect(first.actor).toEqual(actor)
  for (const kind of ['SYSTEM', 'CLI', 'ANONYMOUS']) {
    const next = operation({kind})
    expect(next.actor).toEqual({kind})
    expect(next.id).not.toBe(first.id)
    expect(() => operation({kind, userId: actor.userId})).toThrow('Invalid audit data')
  }
  expect(() => operation({...actor, role: undefined})).toThrow('Invalid audit data')
  expect(success(policies, job).objectId).toBeUndefined()
})

test('creation, edit, explicit null, excluded-only changes and unknown policies', () => {
  const extra = {title: 'private-marker', description: 'private-marker', password: 'private-marker',
    nested: {token: 'private-marker'}, userAgent: 'private-marker', ip: 'private-marker'}
  const create = success(policies, {...change, before: undefined, after: {...change.after, ...extra}})
  expect(create.before).toBeUndefined()
  expect(create.after).toEqual(change.after)
  expect(JSON.stringify(create)).not.toContain('private-marker')
  const edit = success(policies, change)
  expect(edit.before).toEqual({capacity: 8})
  expect(edit.after).toEqual({capacity: 12})
  expect(success(policies, {...change, after: {...change.before, floor: null}}).after).toEqual({floor: null})
  const same = success(policies, {...change, after: {...change.before, ...extra}})
  expect([same.before, same.after]).toEqual([undefined, undefined])
  expect(() => success(policies, {action:'unknown'})).toThrow('Unknown audit action')
  expect(() => success(policies, {...change, after: extra})).toThrow('Invalid audit data')
})

test.each(['https://example.invalid/Activate/marker', 'HTTPS://example.invalid/reset/marker',
  'BeAreR \t marker', 'PASSWORD  = marker', 'cookie: marker', 'token: marker'
])('reject unsafe user values and mask generated text %s', value => {
  for (const input of [{explanation: value}, {internalComment: value}]) {
    expect(() => success(policies, {...change, ...input})).toThrow(SensitiveInput)
  }
  expect(success(policies, {...job, generatedText: value}).generatedText).toBe('[REDACTED]')
})

test('safe explanation and comment remain separate', () => {
  const event = success(policies, {...change, explanation: 'Password reset requested'})
  expect(event.explanation).toBe('Password reset requested')
  expect(event.internalComment).toBe(change.internalComment)
})

test('timeout preserves failure and releases a late checkout without writing', async () => {
  vi.useFakeTimers()
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    const late = {release: vi.fn(), query: vi.fn()}
    const original = new Error('private-marker')
    const connect = vi.fn().mockRejectedValueOnce(original)
      .mockImplementationOnce(() => new Promise(resolve => setTimeout(() => resolve(late), 2100)))
    const count = auditLossCount()
    const result = expect(new AuditWriter({connect}, policies).run(actor, job, [], vi.fn())).rejects.toBe(original)
    await vi.advanceTimersByTimeAsync(2000)
    await result
    expect(auditLossCount()).toBe(count + 1)
    expect(log.mock.calls).toEqual([['Audit attempt could not be recorded']])
    await vi.advanceTimersByTimeAsync(100)
    expect(late.release).toHaveBeenCalledOnce()
    expect(late.query).not.toHaveBeenCalled()
  } finally {
    log.mockRestore()
    vi.useRealTimers()
  }
})

test('lost commit response never appends a contradictory failure', async () => {
  const query = vi.fn(async sql => {
    if (sql === 'COMMIT') throw new Error('lost connection')
  })
  const release = vi.fn()
  const connect = vi.fn(async () => ({query, release}))
  await expect(new AuditWriter({connect}, policies).run(actor, job, [], vi.fn())).rejects.toThrow('lost connection')
  expect(release).toHaveBeenCalledWith(true)
  expect(connect).toHaveBeenCalledOnce()
})
