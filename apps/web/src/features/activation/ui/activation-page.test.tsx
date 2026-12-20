// @vitest-environment jsdom
import { StrictMode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { ActivationPage } from './activation-page'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const token = 'synthetic-link'
const proof = 'synthetic-proof'
const password = '  synthetic phrase  '
const label = 'Новый пароль'
const submit = () => screen.getByRole('button', { name: 'Установить пароль' }) as HTMLButtonElement

function open(link = token) {
  const client = new QueryClient()
  const cacheEvent = vi.fn(() => undefined)
  client.getQueryCache().subscribe(cacheEvent)
  client.getMutationCache().subscribe(cacheEvent)
  const fetch = vi.fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(Response.json({ csrfToken: proof }))
    .mockResolvedValueOnce(Response.json({ valid: true }))
  vi.stubGlobal('fetch', fetch)
  const takeToken = vi.fn().mockReturnValueOnce(link).mockReturnValue('')
  const page = <StrictMode><QueryClientProvider client={client}>
    <ActivationPage takeToken={takeToken} />
  </QueryClientProvider></StrictMode>
  render(page)
  return { fetch, takeToken, cacheEvent }
}

async function enter(value: string) {
  const input = await screen.findByLabelText<HTMLInputElement>(label)
  fireEvent.change(input, { target: { value } })
  return input
}

test('missing link sends no requests and never mounts a form', async () => {
  const { fetch } = open('')
  await screen.findByText('Откройте исходную ссылку активации.')
  expect(fetch).not.toHaveBeenCalled()
  expect(screen.queryByLabelText(label)).toBeNull()
})

test('a late CSRF result after unmount cannot start validation', async () => {
  let resolve!: (response: Response) => void
  const fetch = vi.fn<typeof globalThis.fetch>()
    .mockReturnValueOnce(new Promise<Response>(done => { resolve = done }))
  vi.stubGlobal('fetch', fetch)
  const view = render(<ActivationPage takeToken={() => token} />)
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1))
  view.unmount()
  expect(fetch.mock.calls[0][1]?.signal?.aborted).toBe(true)
  await act(async () => { resolve(Response.json({ csrfToken: proof })) })
  expect(fetch).toHaveBeenCalledTimes(1)
})

test('Strict Mode consumes the link once and an empty submit cannot reach the API', async () => {
  const { fetch, takeToken } = open()
  const input = await screen.findByLabelText<HTMLInputElement>(label)
  expect(takeToken).toHaveBeenCalledTimes(1)
  fireEvent.click(submit())
  const error = await screen.findByText('Введите пароль.')
  await waitFor(() => expect(document.activeElement === input).toBe(true))
  expect(input.getAttribute('aria-describedby')).toBe(error.id)
  expect(input.getAttribute('aria-invalid')).toBe('true')
  expect(fetch).toHaveBeenCalledTimes(2)
})

test('silent password manager fill submits the exact DOM value without a strength event', async () => {
  const { fetch } = open()
  fetch.mockResolvedValueOnce(new Response(null, { status: 204 }))
  const input = await screen.findByLabelText<HTMLInputElement>(label)
  expect(input.type).toBe('password')
  expect(input.autocomplete).toBe('new-password')
  input.value = password
  fireEvent.click(submit())
  await screen.findByRole('heading', { name: 'Учётная запись активирована' })
  expect(fetch.mock.calls[2][1]?.body === JSON.stringify({ token, password })).toBe(true)
})

test('paste is allowed and the live strength estimate stays local', async () => {
  const { fetch } = open()
  const input = await screen.findByLabelText<HTMLInputElement>(label)
  const value = '  синтетическая фраза 🔐  '
  // jsdom does not implement the default insertion after an uncancelled paste.
  expect(fireEvent.paste(input, { clipboardData: { getData: () => value } })).toBe(true)
  fireEvent.input(input, { inputType: 'insertFromPaste', target: { value } })
  const rating = screen.getByText('Оценка надёжности: высокая')
  expect(rating.getAttribute('aria-live')).toBe('polite')
  expect(input.value === value).toBe(true)
  await enter('abcdefghijklmn🔐')
  expect(rating.textContent).toBe('Оценка надёжности: средняя')
  await enter('abcdefghijklm🔐')
  expect(rating.textContent).toBe('Оценка надёжности: низкая')
  expect(fetch).toHaveBeenCalledTimes(2)
})

test.each([
  ['PASSWORD_TOO_SHORT', 'short', 'Используйте не менее 15 символов.'],
  ['PASSWORD_TOO_LONG', '🔐'.repeat(129), 'Используйте не более 128 символов.'],
  ['PASSWORD_BLOCKED', 'synthetic blocked phrase', 'Этот пароль встречается в списке небезопасных паролей. Выберите другой.'],
])('%s is announced for the field and editing clears the error', async (code, value, message) => {
  const { fetch } = open()
  fetch.mockResolvedValueOnce(Response.json({ code }, { status: 422 }))
  const input = await enter(value)
  fireEvent.click(submit())
  const error = await screen.findByText(message)
  await waitFor(() => expect(document.activeElement === input).toBe(true))
  expect(input.value === value).toBe(true)
  expect(fetch.mock.calls[2][1]?.body === JSON.stringify({ token, password: value })).toBe(true)
  expect(input.getAttribute('aria-describedby')).toBe(error.id)
  expect(error.getAttribute('aria-live')).toBe('polite')
  expect(input.getAttribute('aria-invalid')).toBe('true')
  await enter(password)
  await waitFor(() => expect(input.getAttribute('aria-invalid')).toBe('false'))
  expect(fetch).toHaveBeenCalledTimes(3)
})

test('one pending POST preserves spaces and leaves both Query caches untouched', async () => {
  const { fetch, cacheEvent } = open()
  let resolve!: (response: Response) => void
  fetch.mockReturnValueOnce(new Promise<Response>(done => { resolve = done }))
  const input = await enter(password)
  fireEvent.click(submit())
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(3))
  expect(submit().disabled).toBe(true)
  fireEvent.submit(input.form!)
  expect(fetch.mock.calls[2][1]?.body === JSON.stringify({ token, password })).toBe(true)
  resolve(new Response(null, { status: 204 }))
  await screen.findByRole('heading', { name: 'Учётная запись активирована' })
  expect(input.value.length).toBe(0)
  expect(screen.queryByLabelText(label)).toBeNull()
  expect(fetch).toHaveBeenCalledTimes(3)
  expect(cacheEvent).not.toHaveBeenCalled()
})

test.each(['expired', 'lost'])('manual recovery after %s uses fresh proof and never replays input', async reason => {
  const { fetch, cacheEvent } = open()
  if (reason === 'expired') {
    fetch.mockResolvedValueOnce(Response.json({ code: 'CSRF_INVALID' }, { status: 403 }))
  } else {
    fetch.mockRejectedValueOnce(new TypeError('synthetic outage'))
  }
  fetch.mockResolvedValueOnce(Response.json({ csrfToken: 'replacement' }))
    .mockResolvedValueOnce(Response.json({ valid: true }))
  const previous = await enter(password)
  fireEvent.click(submit())
  const name = reason === 'expired' ? 'Обновить защиту' : 'Проверить состояние ссылки'
  const retry = await screen.findByRole('button', { name })
  expect(previous.value.length).toBe(0)
  expect(screen.queryByLabelText(label)).toBeNull()
  expect(fetch).toHaveBeenCalledTimes(3)
  fireEvent.click(retry)
  const input = await screen.findByLabelText<HTMLInputElement>(label)
  expect(input.value.length).toBe(0)
  expect(fetch.mock.calls.slice(3).map(([url]) => url)).toEqual([
    '/api/security/csrf', '/api/accounts/activation/validate',
  ])
  const validation = fetch.mock.calls[4][1]
  expect(validation?.body === JSON.stringify({ token })).toBe(true)
  expect(new Headers(validation?.headers).get('X-CSRF-Token') === 'replacement').toBe(true)
  expect(fetch).toHaveBeenCalledTimes(5)
  fetch.mockResolvedValueOnce(new Response(null, { status: 204 }))
  const next = 'different synthetic phrase'
  await enter(next)
  fireEvent.click(submit())
  await screen.findByRole('heading', { name: 'Учётная запись активирована' })
  expect(fetch).toHaveBeenCalledTimes(6)
  const submission = fetch.mock.calls[5][1]
  expect(submission?.body === JSON.stringify({ token, password: next })).toBe(true)
  expect(new Headers(submission?.headers).get('X-CSRF-Token') === 'replacement').toBe(true)
  expect(cacheEvent).not.toHaveBeenCalled()
})

test('pagehide cancels an outstanding submission and ignores late success', async () => {
  const { fetch } = open()
  let resolve!: (response: Response) => void
  fetch.mockReturnValueOnce(new Promise<Response>(done => { resolve = done }))
  const input = await enter(password)
  fireEvent.click(submit())
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(3))
  fireEvent(window, new Event('pagehide'))
  expect(input.value.length).toBe(0)
  expect(fetch.mock.calls[2][1]?.signal?.aborted).toBe(true)
  await act(async () => { resolve(new Response(null, { status: 204 })) })
  expect(screen.getByText('Откройте исходную ссылку активации.')).toBeTruthy()
  expect(screen.queryByLabelText(label)).toBeNull()
})
