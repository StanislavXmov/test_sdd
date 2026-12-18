import { expect, test } from 'vitest'
import { success } from './audit.event'
import { SensitiveInput } from './audit.errors'
import { change, job, policies } from '../../../test/fixtures/audit'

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
