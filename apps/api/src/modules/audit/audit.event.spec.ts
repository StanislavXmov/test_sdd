import { expect, test } from 'vitest'
import { operation, success } from './audit.event'
import type { Actor } from './audit.types'
import { actor, change, job, policies } from '../../../test/fixtures/audit'

test('actor snapshots and inconsistent identities', () => {
  const user: Actor = {...actor}
  const first = operation(user)
  user.role = 'EMPLOYEE'
  expect(first.actor).toEqual(actor)
  for (const kind of ['SYSTEM', 'CLI', 'ANONYMOUS'] as const) {
    const next = operation({kind})
    expect(next.actor).toEqual({kind})
    expect(next.id).not.toBe(first.id)
    expect(() => operation({kind, userId: actor.userId})).toThrow('Invalid audit data')
  }
  expect(() => operation({kind: 'USER', userId: actor.userId})).toThrow('Invalid audit data')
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
