import { expect, test } from 'vitest'
import { activationReducer as reduce, initialState } from './activation.reducer'
import { feedback, retryLabel } from '../messages'

const form = reduce(initialState, { type: 'valid' })

test('only activation from the form confirms success', () => {
  expect(reduce(initialState, { type: 'activated' })).toEqual(initialState)
  expect(reduce(form, { type: 'activated' })).toEqual({ status: 'success' })
})

test('a preliminary outage allows a manual check without claiming a submission', () => {
  const state = reduce(initialState, { type: 'failure', code: 'SERVICE_UNAVAILABLE' })
  expect(retryLabel(state)).toBe('Повторить попытку')
  expect(reduce(state, { type: 'check' })).toEqual(initialState)
})

test.each(['SERVICE_UNAVAILABLE', 'INTERNAL_ERROR'] as const)(
  'preserves uncertainty after %s through throttling and failed checks', code => {
    const lost = reduce(form, { type: 'failure', code })
    expect(retryLabel(lost)).toBe('Проверить состояние ссылки')
    const waiting = reduce(reduce(lost, { type: 'check' }), { type: 'throttled', seconds: 17 })
    expect(feedback(waiting)).toContain('17 сек.')
    expect(feedback(waiting)).toContain('могла быть активирована')
    expect(reduce(waiting, { type: 'check' })).toBe(waiting)
    const ready = reduce(waiting, { type: 'waitElapsed', seconds: 17 })
    expect(retryLabel(ready)).toBe('Проверить состояние ссылки')
    const outage = reduce(reduce(ready, { type: 'check' }), { type: 'failure', code })
    expect(feedback(outage)).toContain('могла быть активирована')
    const checking = reduce(outage, { type: 'check' })
    expect(reduce(checking, { type: 'valid' })).toEqual(form)
    const invalid = reduce(checking, { type: 'failure', code: 'INVALID_ACTIVATION_TOKEN' })
    expect(feedback(invalid)).toContain('Активация могла завершиться')
    expect(retryLabel(invalid)).toBeUndefined()
  })

test('only an expired CSRF proof offers renewal after a 403', () => {
  expect(retryLabel(reduce(form, { type: 'failure', code: 'CSRF_INVALID' }))).toBe('Обновить защиту')
  const rejected = reduce(form, { type: 'failure', code: 'ORIGIN_REJECTED' })
  expect(rejected.status).toBe('invalid')
  expect(retryLabel(rejected)).toBeUndefined()
})

test('late responses cannot reopen a cleared or completed page', () => {
  for (const state of [reduce(form, { type: 'clear' }), reduce(form, { type: 'activated' })]) {
    expect(reduce(state, { type: 'valid' })).toEqual(state)
    expect(reduce(state, { type: 'failure', code: 'INTERNAL_ERROR' })).toEqual(state)
  }
})
