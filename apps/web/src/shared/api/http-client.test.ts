import { afterEach, expect, test, vi } from 'vitest'
import { request } from './http-client'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const read = (signal?: AbortSignal) =>
  request('/api/example', { method: 'GET', signal }, ({ data }) => data)

test('GET stays on the same origin and never follows redirects', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(Response.json({ ok: true }))
  vi.stubGlobal('fetch', fetch)
  await expect(read()).resolves.toEqual({ ok: true })
  expect(fetch).toHaveBeenCalledExactlyOnceWith('/api/example', expect.objectContaining({
    method: 'GET', credentials: 'same-origin', mode: 'same-origin',
    redirect: 'error', cache: 'no-store', referrerPolicy: 'no-referrer',
    signal: expect.any(AbortSignal),
  }))
  expect(fetch.mock.calls[0][1]?.body).toBeUndefined()
  expect(fetch.mock.calls[0][1]?.headers).toBeUndefined()
})

test('does not expose the original exception or replay a failed request', async () => {
  const fetch = vi.fn().mockRejectedValue(new Error('synthetic private diagnostics'))
  vi.stubGlobal('fetch', fetch)
  await expect(read()).rejects.toMatchObject({
    name: 'HttpError', kind: 'network', message: 'network',
  })
  expect(fetch).toHaveBeenCalledTimes(1)
})

test.each([
  new Response('synthetic diagnostics', { headers: { 'Content-Type': 'application/json' } }),
  new Response('{"ok":true}', { headers: { 'Content-Type': 'text/html' } }),
])('rejects malformed or mislabeled JSON without exposing the body %#', async response => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response))
  await expect(read()).rejects.toMatchObject({ message: 'invalid-response' })
})

test('an already cancelled call never starts Fetch', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  await expect(read(AbortSignal.abort())).rejects.toMatchObject({ kind: 'cancelled' })
  expect(fetch).not.toHaveBeenCalled()
})

test.each(['timeout', 'cancelled'])('propagates %s to the in-flight request', async kind => {
  const caller = new AbortController()
  const timer = new AbortController()
  const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(timer.signal)
  const fetch = vi.fn<typeof globalThis.fetch>((_, init) =>
    new Promise<Response>((_, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('synthetic reason')))
    }))
  vi.stubGlobal('fetch', fetch)
  const result = read(caller.signal)
  expect(timeout).toHaveBeenCalledWith(10_000)
  if (kind === 'timeout') timer.abort()
  else caller.abort()
  await expect(result).rejects.toMatchObject({ kind })
  expect(fetch).toHaveBeenCalledTimes(1)
})

test('cancellation during body consumption prevents decoding', async () => {
  const caller = new AbortController()
  const response = Response.json({})
  vi.spyOn(response, 'json').mockImplementation(async () => {
    caller.abort()
    return {}
  })
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response))
  const decode = vi.fn()
  await expect(request('/api/example', { method: 'GET', signal: caller.signal }, decode))
    .rejects.toMatchObject({ kind: 'cancelled' })
  expect(decode).not.toHaveBeenCalled()
})
