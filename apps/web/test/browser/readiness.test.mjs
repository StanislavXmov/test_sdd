import { EventEmitter } from 'node:events'
import { expect, test } from 'vitest'
import { resolveConfig } from 'vite'
import { observeReadiness, openRoot } from './readiness.mjs'

const origin = 'https://127.0.0.1:5183/'
const marker = 'private-synthetic-marker'

async function failure(run) {
  const trace = { forwarded: 0, upstream: null }
  const proxy = new EventEmitter()
  const config = await resolveConfig({
    configFile: false, envFile: false, plugins: [observeReadiness(trace)],
    server: { proxy: { '/api': 'http://127.0.0.1:3000' } },
  }, 'serve')
  expect(config.server.watch).toBeNull()
  expect(config.server.ws).not.toBe(false)
  const api = config.server.proxy['/api']
  expect(api.target).toBe('http://127.0.0.1:3000')
  api.configure(proxy)
  const page = new EventEmitter()
  page.getByRole = () => ({ isVisible: async () => false })
  page.waitForRequest = async url => run(page, proxy, url)
  page.goto = async () => ({
    status: () => 200,
    headers: () => ({ 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }),
  })
  const error = await openRoot(page, origin, trace).catch(reason => reason)
  expect(page.eventNames()).toEqual([])
  expect(error.message).not.toContain(marker)
  expect(error.message).not.toContain(origin)
  return JSON.parse(error.message.replace('Root readiness failed: ', ''))
}

test('outdated module before readiness is distinct from other 504 responses', async () => {
  const result = await failure(page => {
    for (const text of ['Outdated Optimize Dep', 'Outdated Request']) {
      page.emit('response', {
        request: () => ({ resourceType: () => 'script' }),
        status: () => 504, statusText: () => text,
      })
    }
    page.emit('pageerror', new Error(marker))
    throw new Error(origin + marker)
  })
  expect(result).toMatchObject({
    scriptErrors: [504, 504], outdated: 1, pageErrors: 1, requested: 0, proxy: { forwarded: 0 },
  })
})

test('failed scripts expose only fixed categories and Chromium codes', async () => {
  const result = await failure(page => {
    for (const [path, errorText] of [
      ['assets/providers-' + marker + '.js', 'net::ERR_CONNECTION_RESET'],
      ['node_modules/' + marker, 'net::ERR_ABORTED'],
      ['src/main.tsx', 'net::ERR_FAILED ' + marker],
      [marker, marker],
    ]) {
      page.emit('requestfailed', {
        resourceType: () => 'script',
        url: () => origin + path + '?v=' + marker + '#token=' + marker,
        failure: () => ({ errorText }),
      })
    }
    throw new Error(marker)
  })
  expect(result.failedScripts).toBe(4)
  expect(result.scripts).toEqual([
    { source: 'providers', code: 'net::ERR_CONNECTION_RESET' },
    { source: 'dependency', code: 'net::ERR_ABORTED' },
    { source: '/src/main.tsx', code: 'unknown' },
    { source: 'other', code: 'unknown' },
  ])
})

test('a failed readiness request retains proxy evidence without exposing request data', async () => {
  const result = await failure((page, proxy, url) => {
    const request = { url: () => url, resourceType: () => 'fetch', response: async () => null }
    page.emit('request', request)
    proxy.emit('proxyReq', {}, { url: '/api/security/csrf' })
    proxy.emit('proxyReq', {}, { url: '/api/health/ready' })
    proxy.emit('proxyRes', { statusCode: 200 }, { url: '/api/health/ready' })
    page.emit('requestfailed', request)
    return request
  })
  expect(result).toMatchObject({
    phase: 'readiness response', requested: 1, failed: 1, status: null,
    proxy: { forwarded: 1, upstream: 200 },
  })
})
