// @vitest-environment jsdom
import { createMemoryHistory } from '@tanstack/react-router'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { createApp } from '@app/providers'

const ready = '/api/health/ready'
const csrf = '/api/security/csrf'
const validate = '/api/accounts/activation/validate'
const activate = '/api/accounts/activate'
const missing = 'Откройте исходную ссылку активации.'
const label = 'Новый пароль'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function open(path: '/' | '/activate', responses: Response[], link = '') {
  const history = createMemoryHistory({ initialEntries: [path] })
  const takeToken = vi.fn(() => {
    const value = link
    link = ''
    return value
  })
  const paths: string[] = []
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('fetch', async (url: string) => {
    paths.push(url)
    const response = responses.shift()
    if (!response) throw new Error('Unexpected request')
    return response
  })
  const { element, client, router } = createApp(takeToken, history)
  render(element)
  async function navigate(to: '/' | '/activate') {
    await act(async () => { void router.navigate({ to }) })
  }
  return { paths, client, takeToken, navigate }
}

test('root probes once per visit and activation without a link sends no requests', async () => {
  const app = open('/', [
    Response.json({ status: 'unavailable' }, { status: 503 }),
    Response.json({ status: 'ready' }),
  ])
  await screen.findByText('Сервис временно недоступен')
  expect(app.takeToken).not.toHaveBeenCalled()
  await app.navigate('/activate')
  await screen.findByText(missing)
  expect(app.paths).toEqual([ready])
  await app.navigate('/')
  await screen.findByText('Сервис доступен')
  expect(app.paths).toEqual([ready, ready])
})

const bootstrap = () => Response.json({ csrfToken: 'synthetic-proof' })
const valid = () => Response.json({ valid: true })

test.each([
  {
    stage: 'proof acquisition', before: [csrf], action: 'Повторить попытку',
    failure: () => [Response.json({ code: 'SERVICE_UNAVAILABLE' }, { status: 503 })],
  },
  {
    stage: 'proof rejection', before: [csrf, validate], action: 'Обновить защиту',
    failure: () => [bootstrap(), Response.json({ code: 'CSRF_INVALID' }, { status: 403 })],
  },
])('manual recovery after $stage keeps the form hidden until validation', async ({ before, action, failure }) => {
  const app = open('/activate', [
    ...failure(), Response.json({ csrfToken: 'replacement' }), valid(),
  ], 'synthetic-link')
  const retry = await screen.findByRole('button', { name: action })
  expect(screen.queryByLabelText(label)).toBeNull()
  expect(app.paths).toEqual(before)
  fireEvent.click(retry)
  const input = await screen.findByLabelText<HTMLInputElement>(label)
  expect(input.value.length).toBe(0)
  expect(app.paths).toEqual([...before, csrf, validate])
  expect(app.takeToken).toHaveBeenCalledTimes(1)
})

async function submit() {
  const input = await screen.findByLabelText<HTMLInputElement>(label)
  fireEvent.change(input, { target: { value: 'synthetic password phrase' } })
  fireEvent.click(screen.getByRole('button', { name: 'Установить пароль' }))
}

test('confirmation stays outside Query and route re-entry cannot reuse the link', async () => {
  const app = open('/activate', [
    bootstrap(), valid(), new Response(null, { status: 204 }), Response.json({ status: 'ready' }),
  ], 'synthetic-link')
  await submit()
  await screen.findByRole('heading', { name: 'Учётная запись активирована' })
  expect(app.paths).toEqual([csrf, validate, activate])
  expect(app.client.getQueryCache().getAll()).toHaveLength(0)
  expect(app.client.getMutationCache().getAll()).toHaveLength(0)
  await app.navigate('/')
  await screen.findByText('Сервис доступен')
  await app.navigate('/activate')
  await screen.findByText(missing)
  expect(screen.queryByLabelText(label)).toBeNull()
  expect(app.paths).toEqual([csrf, validate, activate, ready])
})

test('a throttled validation shows the server wait and retries only on request', async () => {
  const app = open('/activate', [
    bootstrap(),
    Response.json({ code: 'RATE_LIMIT_EXCEEDED' }, { status: 429, headers: { 'Retry-After': '12' } }),
    valid(),
  ], 'synthetic-link')
  await screen.findByText(/Повторите через 12 сек/)
  expect(app.paths).toEqual([csrf, validate])
  fireEvent.click(screen.getByRole('button', { name: 'Повторить попытку' }))
  await screen.findByLabelText(label)
  expect(app.paths).toEqual([csrf, validate, validate])
})

test('ambiguous redemption and invalid manual check never assert success or replay a password', async () => {
  const app = open('/activate', [
    bootstrap(), valid(), Response.json({ code: 'SERVICE_UNAVAILABLE' }, { status: 503 }),
    bootstrap(), Response.json({ code: 'INVALID_ACTIVATION_TOKEN' }, { status: 400 }),
  ], 'synthetic-link')
  await submit()
  const retry = await screen.findByRole('button', { name: 'Проверить состояние ссылки' })
  expect(app.paths).toEqual([csrf, validate, activate])
  fireEvent.click(retry)
  await screen.findByText(/Активация могла завершиться/)
  expect(screen.queryByText('Учётная запись активирована')).toBeNull()
  expect(app.paths).toEqual([csrf, validate, activate, csrf, validate])
})
