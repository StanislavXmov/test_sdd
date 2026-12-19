import { afterEach, expect, test, vi } from 'vitest'
import { getCsrfProof } from '@shared/api/csrf'
import { activate, validateLink } from './activation.api'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const token = 'synthetic-link'
const proof = 'synthetic-proof'
const password = '  synthetic phrase  '
const save = () => activate(token, password, proof)
const check = () => validateLink(token, proof)

test('gets proof without credentials in the body and sends it on both POSTs', async () => {
  const empty = new Response(null, { status: 204 })
  const json = vi.spyOn(empty, 'json')
  const fetch = vi.fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(Response.json({ csrfToken: proof }))
    .mockResolvedValueOnce(Response.json({ valid: true }))
    .mockResolvedValueOnce(empty)
  vi.stubGlobal('fetch', fetch)
  await expect(getCsrfProof()).resolves.toEqual({ csrfToken: proof })
  await expect(check()).resolves.toEqual({ valid: true })
  await expect(save()).resolves.toEqual({ activated: true })
  expect(json).not.toHaveBeenCalled()
  expect(fetch.mock.calls.map(([url]) => url)).toEqual([
    '/api/security/csrf', '/api/accounts/activation/validate', '/api/accounts/activate',
  ])
  const [get, validate, submit] = fetch.mock.calls.map(([, options]) => options)
  expect(get?.method).toBe('GET')
  expect(get?.body).toBeUndefined()
  expect(get?.headers).toBeUndefined()
  for (const options of [validate, submit]) {
    expect(options?.method).toBe('POST')
    expect(options?.headers).toEqual({ 'Content-Type': 'application/json', 'X-CSRF-Token': proof })
  }
  expect(validate?.body).toBe(JSON.stringify({ token }))
  expect(submit?.body).toBe(JSON.stringify({ token, password }))
})

test.each<[number, string]>([
  [500, 'INTERNAL_ERROR'], [503, 'SERVICE_UNAVAILABLE'],
])('does not retry CSRF bootstrap on %i', async (status, code) => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ code }, { status }))
  vi.stubGlobal('fetch', fetch)
  await expect(getCsrfProof()).resolves.toEqual({ code })
  expect(fetch).toHaveBeenCalledTimes(1)
})

test.each<[number, string]>([
  [400, 'INVALID_REQUEST'], [400, 'INVALID_ACTIVATION_TOKEN'],
  [403, 'ORIGIN_REJECTED'], [403, 'CSRF_INVALID'],
  [422, 'PASSWORD_TOO_SHORT'], [422, 'PASSWORD_TOO_LONG'], [422, 'PASSWORD_BLOCKED'],
  [500, 'INTERNAL_ERROR'], [503, 'SERVICE_UNAVAILABLE'],
])('returns %i %s without refresh or replay', async (status, code) => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ code }, { status }))
  vi.stubGlobal('fetch', fetch)
  await expect(save()).resolves.toEqual({ code })
  expect(fetch).toHaveBeenCalledTimes(1)
})

test.each<[() => Promise<unknown>, number, object]>([
  [getCsrfProof, 200, { csrfToken: '' }],
  [getCsrfProof, 200, { csrfToken: proof, extra: true }],
  [check, 200, { valid: true, extra: true }],
  [check, 422, { code: 'PASSWORD_BLOCKED' }],
  [save, 200, { valid: true }],
  [save, 403, { code: 'INVALID_ACTIVATION_TOKEN' }],
  [save, 500, { code: 'SERVICE_UNAVAILABLE' }],
  [save, 503, { code: 'SERVICE_UNAVAILABLE', detail: 'synthetic diagnostics' }],
])('rejects an unexpected response contract %#', async (operation, status, data) => {
  const fetch = vi.fn().mockResolvedValue(Response.json(data, { status }))
  vi.stubGlobal('fetch', fetch)
  await expect(operation()).rejects.toMatchObject({ kind: 'invalid-response', message: 'invalid-response' })
  expect(fetch).toHaveBeenCalledTimes(1)
})

test('validation cannot accept an empty activation success', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
  await expect(check()).rejects.toMatchObject({ kind: 'invalid-response' })
})

test.each(['', 'x'])('checks actual bytes for a streamed 204 (case %#)', async payload => {
  // The Response constructor only permits null bodies with 204.
  const reply = new Response(payload)
  Object.defineProperty(reply, 'status', { value: 204 })
  expect(reply.body).not.toBeNull()
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply))
  if (payload === '') await expect(save()).resolves.toEqual({ activated: true })
  else await expect(save()).rejects.toMatchObject({ kind: 'invalid-response' })
})

test('a 204 advertising a nonempty payload cannot confirm activation', async () => {
  const reply = new Response(null, { status: 204, headers: { 'Content-Length': '8' } })
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply))
  await expect(save()).rejects.toMatchObject({ kind: 'invalid-response' })
})

test.each(['12', undefined, '0', '-1', '1.5', '01', '9007199254740992'])(
  'only accepts positive safe integer Retry-After seconds (%s)', async value => {
    const code = 'RATE_LIMIT_EXCEEDED'
    const headers = new Headers()
    if (value !== undefined) headers.set('Retry-After', value)
    const fetch = vi.fn().mockResolvedValue(Response.json({ code }, { status: 429, headers }))
    vi.stubGlobal('fetch', fetch)
    if (value === '12') await expect(check()).resolves.toEqual({ code, seconds: 12 })
    else await expect(check()).rejects.toMatchObject({ kind: 'invalid-response' })
    expect(fetch).toHaveBeenCalledTimes(1)
  })

test('a lost final response is never retried', async () => {
  const fetch = vi.fn().mockRejectedValue(new TypeError('synthetic failure'))
  vi.stubGlobal('fetch', fetch)
  await expect(save()).rejects.toMatchObject({ kind: 'network' })
  expect(fetch).toHaveBeenCalledTimes(1)
})
