// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { readinessQuery } from '../api/health.queries'
import { HealthPage } from './health-page'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function showHealth(client = new QueryClient()) {
  return render(
    <QueryClientProvider client={client}>
      <HealthPage />
    </QueryClientProvider>,
  )
}

test('shows progress and makes one readiness request on entry', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(Response.json({ status: 'ready' }))
  vi.stubGlobal('fetch', fetch)
  showHealth()
  expect(screen.getByRole('status').textContent).toBe('Проверяем подключение…')
  await screen.findByText('Сервис доступен')
  expect(fetch).toHaveBeenCalledExactlyOnceWith('/api/health/ready', expect.objectContaining({
    method: 'GET', cache: 'no-store',
  }))
})

test('a valid 503 is a known service state', async () => {
  const client = new QueryClient()
  const data = { status: 'unavailable' }
  const fetch = vi.fn().mockResolvedValue(Response.json(data, { status: 503 }))
  vi.stubGlobal('fetch', fetch)
  showHealth(client)
  await screen.findByText('Сервис временно недоступен')
  expect(client.getQueryData(readinessQuery.queryKey)).toEqual(data)
  expect(fetch).toHaveBeenCalledTimes(1)
})

test.each<[number, object]>([
  [503, { status: 'ready' }],
  [200, { status: 'ready', extra: true }],
  [500, { status: 'ready' }],
])('shows unavailable without retrying for response %#', async (status, data) => {
  const client = new QueryClient()
  const fetch = vi.fn().mockResolvedValue(Response.json(data, { status }))
  vi.stubGlobal('fetch', fetch)
  showHealth(client)
  await screen.findByText('Сервис временно недоступен')
  expect(client.getQueryState(readinessQuery.queryKey)?.error).toMatchObject({ kind: 'invalid-response' })
  expect(fetch).toHaveBeenCalledTimes(1)
})

test('a failed fresh probe replaces a previously ready result', async () => {
  const client = new QueryClient()
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({ status: 'ready' }))
    .mockRejectedValueOnce(new Error('synthetic diagnostics'))
  vi.stubGlobal('fetch', fetch)
  const first = showHealth(client)
  await screen.findByText('Сервис доступен')
  first.unmount()
  showHealth(client)
  await screen.findByText('Сервис временно недоступен')
  expect(screen.queryByText('Сервис доступен')).toBeNull()
  expect(fetch).toHaveBeenCalledTimes(2)
})

test('a new visit observes recovery after a 503', async () => {
  const client = new QueryClient()
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({ status: 'unavailable' }, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ status: 'ready' }))
  vi.stubGlobal('fetch', fetch)
  const first = showHealth(client)
  await screen.findByText('Сервис временно недоступен')
  first.unmount()
  showHealth(client)
  await screen.findByText('Сервис доступен')
  expect(fetch).toHaveBeenCalledTimes(2)
})

test('leaving the page cancels the outstanding probe', () => {
  const fetch = vi.fn<typeof globalThis.fetch>((_, init) =>
    new Promise<Response>((_, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('cancelled')))
    }))
  vi.stubGlobal('fetch', fetch)
  const view = showHealth()
  const signal = fetch.mock.calls[0][1]?.signal
  expect(signal?.aborted).toBe(false)
  view.unmount()
  expect(signal?.aborted).toBe(true)
})
