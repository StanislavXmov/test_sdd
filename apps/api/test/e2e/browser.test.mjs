import { afterEach,expect,test,vi } from 'vitest'
import { randomBytes,randomUUID } from 'node:crypto'
import {drizzle} from 'drizzle-orm/node-postgres'
import {migrate} from 'drizzle-orm/node-postgres/migrator'
import { createApi } from '../../dist/app.module.js'
import { smoke } from '../../../web/smoke.mjs'
import { checkApplicationGrid, checkFocus } from '../../../web/test/browser/grid.mjs'
import { withDatabase } from '../fixtures/database.mjs'
import { createCli } from '../../dist/cli.module.js'
import { BootstrapAdminService } from '../../dist/modules/accounts/index.js'
import { administer } from '../../dist/terminal.js'

const browserOrigin = 'https://127.0.0.1:5183'
afterEach(() => { vi.unstubAllEnvs() })

async function provision(runtime) {
  const context = await createCli(runtime)
  try {
    const answers=['Alex','Test','alex@example.test','yes']
    const links=[]
    const result=await administer('create',{
      interactive:true,
      ask:async()=>answers.shift(),
      write:line=>{if(line.startsWith('https://')) links.push(line)},
    },context.get(BootstrapAdminService))
    expect(result).toBe(0)
    expect(links).toHaveLength(1)
    return links[0]
  } finally {await context.close()}
}

async function openActivation(page, link) {
  // Only collect counts and status codes. Playwright errors can include the link.
  const trace = { documents: 0, pageErrors: 0, moduleErrors: 0, csrf: [], validation: [] }
  function onError() { trace.pageErrors++ }
  function onResponse(response) {
    const type = response.request().resourceType()
    if (type === 'document') trace.documents++
    if (type === 'script' && response.status() >= 400) trace.moduleErrors++
    const path = new URL(response.url()).pathname
    if (path === '/api/security/csrf') trace.csrf.push(response.status())
    if (path === '/api/accounts/activation/validate') trace.validation.push(response.status())
  }
  page.on('pageerror', onError)
  page.on('response', onResponse)
  try {
    await page.goto(link)
    const input = page.getByLabel('Новый пароль')
    await input.waitFor()
    return input
  } catch {
    throw new Error('Activation form did not open: ' + JSON.stringify(trace))
  } finally {
    page.off('pageerror', onError)
    page.off('response', onResponse)
  }
}

async function checkActivationStorage(page) {
  // Only return flags and metadata. The anonymous CSRF session cookie is expected.
  expect(await page.evaluate(async () =>
    !localStorage.length && !sessionStorage.length && !document.cookie &&
    !(await indexedDB.databases()).length && !(await caches.keys()).length &&
    !location.hash && !location.search
  )).toBe(true)
  const cookies = await page.context().cookies()
  expect(cookies.map(cookie => cookie.name)).toEqual(['__Host-rooms-csrf'])
  expect(cookies.every(cookie => cookie.httpOnly && cookie.secure && cookie.expires === -1)).toBe(true)
}

async function exerciseActivation(page,link) {
  await page.addInitScript(() => {
    // Record only ordering, never the fragment or the history payload.
    const replace = history.replaceState.bind(history)
    history.replaceState = (state, title, url) => {
      window.firstHistoryWriteClearedLink ??=
        location.hash.startsWith('#token=') && state === null && url === '/activate'
      return replace(state, title, url)
    }
    const request = window.fetch.bind(window)
    window.fetch = async (input, init) => {
      const url = new URL(input instanceof Request ? input.url : input, location.origin)
      if (url.pathname.startsWith('/api/') && location.hash) window.requestBeforeCleanup = true
      const response = await request(input, init)
      // Keep TLS in Chromium. Hide the committed response from the application only.
      if (url.pathname === '/api/accounts/activate' && response.status === 204) {
        window.lostCommittedResponse = true
        throw new TypeError('Failed to fetch')
      }
      return response
    }
  })
  const password=randomUUID()
  const submit=page.getByRole('button',{name:'Установить пароль'})
  const retry=page.getByRole('button',{name:'Проверить состояние ссылки'})
  const paths=[]
  let leaked=false
  const attempts = () => paths.filter(path => path === '/api/accounts/activate').length
  page.on('request',req=>{
    const url=new URL(req.url())
    if(url.pathname.startsWith('/api/')) paths.push(url.pathname)
    if(req.url().includes(link.split('#token=')[1]) || req.url().includes(password)) leaked=true
  })
  // Only the first submission fails before reaching the server.
  await page.route('**/api/accounts/activate', route => route.abort(), { times: 1 })
  const input = await openActivation(page, link)
  expect(await page.evaluate(() =>
    window.firstHistoryWriteClearedLink && !window.requestBeforeCleanup
  )).toBe(true)
  expect(new URL(page.url()).hash.length).toBe(0)
  expect(paths).toEqual(['/api/security/csrf','/api/accounts/activation/validate'])
  expect(await input.getAttribute('autocomplete')).toBe('new-password')
  await input.fill(password)
  await input.press('Tab')
  expect(await submit.evaluate(el=>document.activeElement===el)).toBe(true)
  await submit.press('Enter')
  await retry.waitFor()
  expect(await input.count()).toBe(0)
  await checkActivationStorage(page)
  // The first manual check also loses its response. Only the user may try again.
  const validation = '/api/accounts/activation/validate'
  await page.route('**' + validation, route => route.abort(), { times: 1 })
  await Promise.all([
    page.waitForEvent('requestfailed', req => new URL(req.url()).pathname === validation),
    retry.click(),
  ])
  await retry.waitFor()
  await page.getByText(/могла быть активирована/).waitFor()
  expect(attempts()).toBe(1)
  expect(paths.filter(path => path === validation)).toHaveLength(2)
  await retry.click()
  await input.waitFor()
  expect((await input.inputValue()).length).toBe(0)
  await submit.click()
  await page.getByText('Введите пароль.').waitFor()
  expect(paths.filter(path => path === validation)).toHaveLength(3)
  expect(attempts()).toBe(1)
  expect(await page.evaluate(() => Boolean(window.lostCommittedResponse))).toBe(false)
  await input.fill(password)
  await submit.click()
  await retry.waitFor()
  expect(await page.evaluate(() => window.lostCommittedResponse)).toBe(true)
  await retry.click()
  await page.getByText(/Активация могла завершиться/).waitFor()
  expect(await page.getByRole('heading', { name: 'Учётная запись активирована' }).count()).toBe(0)
  expect(await retry.count()).toBe(0)
  expect(attempts()).toBe(2)
  expect(leaked).toBe(false)
  await checkActivationStorage(page)
  const requestCount = paths.length
  await page.reload()
  await page.getByText('Откройте исходную ссылку активации.').waitFor()
  expect(paths).toHaveLength(requestCount)
  expect(await input.count()).toBe(0)
}

async function browserJourney(check, options) {
  return withDatabase(async ({ pool,runtime }) => {
  await migrate(drizzle(pool), {migrationsFolder:'apps/api/drizzle'})
  vi.stubEnv('APP_ORIGIN', browserOrigin)
  for (const name of ['CSRF_SIGNING_KEY','RATE_LIMIT_KEY']) vi.stubEnv(name,randomBytes(32).toString('hex'))
  const api = await createApi(runtime)
  try {
    await api.listen(3000, '127.0.0.1')
    const link=await provision(runtime)
    expect(link?.startsWith(browserOrigin + '/activate#token=')).toBe(true)
    await smoke(async page => {
      // Start counting after the root page has completed its own probe.
      let readinessRequests = 0
      page.on('request', request => {
        if (new URL(request.url()).pathname === '/api/health/ready') readinessRequests++
      })
      await check(page, link)
      expect(readinessRequests).toBe(0)
    }, options)
    expect((await pool.query("SELECT status FROM rooms.accounts")).rows).toEqual([{status:'ACTIVE'}])
    expect((await pool.query("SELECT 1 FROM rooms.audit_events WHERE action='ACCOUNT_ACTIVATED' AND outcome='SUCCESS'")).rowCount).toBe(1)
  } finally {
    await api.close()
  }
  })
}

test('browser loads the API through the development proxy', () => browserJourney(exerciseActivation), 120000)

test('CSRF renewal checks the link once and waits for a new password', () =>
  browserJourney(async (page, link) => {
    const csrf = '/api/security/csrf'
    const validate = '/api/accounts/activation/validate'
    const activate = '/api/accounts/activate'
    const traffic = []
    page.on('request', request => {
      const { pathname, origin, search } = new URL(request.url())
      if (!pathname.startsWith('/api/')) return
      // Retain only known route names and flags, never headers or payloads.
      traffic.push([
        request.method(), [csrf, validate, activate].includes(pathname) ? pathname : 'unexpected',
        Boolean(request.headers()['x-csrf-token']),
        origin === browserOrigin && !search && !request.headers().referer,
      ])
    })
    // Let the real API reject the first POST to activate before any mutation.
    await page.route('**/api/accounts/activate', route => {
      const headers = { ...route.request().headers(), 'x-csrf-token': 'invalid' }
      return route.continue({ headers })
    }, { times: 1 })

    const input = await openActivation(page, link)
    const initial = [['GET', csrf, false, true], ['POST', validate, true, true]]
    const submission = ['POST', activate, true, true]
    expect(traffic).toEqual(initial)
    await input.fill(randomUUID())
    await input.press('Enter')
    const renew = page.getByRole('button', { name: 'Обновить защиту' })
    await renew.waitFor()
    expect(await input.count()).toBe(0)
    expect(traffic).toEqual([...initial, submission])
    await renew.click()
    await input.waitFor()
    expect((await input.inputValue()).length).toBe(0)
    expect(traffic).toEqual([...initial, submission, ...initial])
    await input.fill(randomUUID())
    await input.press('Enter')
    await page.getByRole('heading', { name: 'Учётная запись активирована' }).waitFor()
    expect(traffic).toEqual([...initial, submission, ...initial, submission])
  }), 120000)

test('a throttled double submit waits for a manual check and fresh entry', () =>
  browserJourney(async (page, link) => {
    const input = await openActivation(page, link)
    const paths = []
    const activate = '/api/accounts/activate'
    const validate = '/api/accounts/activation/validate'
    page.on('request', request => {
      const path = new URL(request.url()).pathname
      if (path.startsWith('/api/')) paths.push(path)
    })
    await page.route('**' + activate, route => route.fulfill({
      status: 429, headers: { 'Retry-After': '1' }, json: { code: 'RATE_LIMIT_EXCEEDED' },
    }), { times: 1 })
    await input.fill(randomUUID())
    await input.evaluate(element => {
      element.form.requestSubmit()
      element.form.requestSubmit()
    })
    const retry = page.getByRole('button', { name: 'Повторить попытку' })
    await page.getByText(/Повторите через 1 сек/).waitFor()
    expect(await retry.isDisabled()).toBe(true)
    expect(await input.count()).toBe(0)
    await page.getByText('Теперь можно повторить проверку ссылки.').waitFor()
    expect(paths).toEqual([activate])
    await retry.click()
    await input.waitFor()
    expect((await input.inputValue()).length).toBe(0)
    expect(paths).toEqual([activate, validate])
    await input.fill(randomUUID())
    await input.press('Enter')
    await page.getByRole('heading', { name: 'Учётная запись активирована' }).waitFor()
    expect(paths).toEqual([activate, validate, activate])
  }), 120000)

test.each([false, true])('GRID keyboard journey clears the form and success on reload (blocked fonts %s)', blocked =>
  browserJourney(async (page,link)=>{
    await checkApplicationGrid(page, blocked)
    const input = await openActivation(page, link)
    await checkApplicationGrid(page, blocked, input)
    await page.keyboard.insertText('Ёлки и клёны')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Space')
    await page.getByText('Используйте не менее 15 символов.').waitFor()
    expect(await input.getAttribute('aria-invalid')).toBe('true')
    await page.locator('input[aria-invalid="true"]:focus-visible').waitFor()
    await checkFocus(input)
    await checkApplicationGrid(page, blocked)
    await page.keyboard.press('Control+a')
    await page.keyboard.insertText(randomUUID())
    await page.getByText('От 15 до 128 символов. Можно использовать пробелы.').waitFor()
    const [activation] = await Promise.all([
      page.waitForResponse(response =>
        response.request().method() === 'POST' &&
        new URL(response.url()).pathname === '/api/accounts/activate'),
      page.keyboard.press('Enter'),
    ])
    expect(activation.status()).toBe(204)
    await page.getByRole('heading',{name:'Учётная запись активирована'}).waitFor()
    expect(await input.count()).toBe(0)
    await checkActivationStorage(page)
    await checkApplicationGrid(page, blocked)
    await page.reload()
    await page.getByText('Откройте исходную ссылку активации.').waitFor()
    await checkApplicationGrid(page, blocked)
  }, { blockFonts: blocked }), 120000)
