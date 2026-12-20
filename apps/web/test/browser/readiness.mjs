import assert from 'node:assert/strict'

const readyPath = '/api/health/ready'

// Instrument the configured proxy without making an extra readiness request.
export function observeReadiness(trace) {
  return {
    name: 'observe-browser-readiness',
    config(config) {
      const target = config.server.proxy['/api']
      assert.equal(typeof target, 'string')
      // Vite skips null overrides during merge. Set this after the file config
      // has been merged so the watcher stays off and the WebSocket stays on.
      config.server.watch = null
      config.server.proxy['/api'] = {
        target, changeOrigin: true,
        configure(proxy) {
          proxy.on('proxyReq', (_, req) => {
            if (req.url === readyPath) trace.forwarded++
          })
          proxy.on('proxyRes', (res, req) => {
            if (req.url === readyPath) trace.upstream = res.statusCode
          })
        },
      }
      return config
    },
  }
}

// Never return the raw path, query, fragment, credentials or browser message.
export function scriptFailure(request) {
  const path = new URL(request.url()).pathname
  const code = request.failure()?.errorText
  let source = 'other'
  if (path === '/src/main.tsx' || path === '/src/app/providers.tsx' || path === '/@vite/client') source = path
  else if (path.startsWith('/src/')) source = 'source'
  else if (path.startsWith('/node_modules/')) source = 'dependency'
  else if (path.startsWith('/assets/')) {
    if (path.startsWith('/assets/index-')) source = 'entry'
    else if (path.startsWith('/assets/providers-')) source = 'providers'
    else if (path.startsWith('/assets/activate.lazy-')) source = 'activation'
    else source = 'asset'
  }
  return { source, code: /^net::ERR_[A-Z0-9_]{1,64}$/.test(code) ? code : 'unknown' }
}

export async function openRoot(page, origin, trace) {
  const url = new URL(readyPath, origin).href
  const heading = page.getByRole('heading', { name: 'Переговорные' })
  const stats = {
    documents: [], scriptErrors: [], outdated: 0, failedScripts: 0, pageErrors: 0,
    requested: 0, failed: 0, status: null, proxy: trace, scripts: [],
  }
  const listeners = {
    pageerror() { stats.pageErrors++ },
    request(req) {
      if (req.url() === url) stats.requested++
    },
    requestfailed(req) {
      if (req.url() === url) stats.failed++
      if (req.resourceType() === 'script') {
        stats.failedScripts++
        if (stats.scripts.length < 8) stats.scripts.push(scriptFailure(req))
      }
    },
    response(res) {
      const type = res.request().resourceType()
      if (type === 'document') stats.documents.push(res.status())
      if (type === 'script' && res.status() >= 400) {
        stats.scriptErrors.push(res.status())
        if (res.status() === 504 && res.statusText() === 'Outdated Optimize Dep') stats.outdated++
      }
    },
  }
  for (const [event, listener] of Object.entries(listeners)) page.on(event, listener)
  let phase = 'navigation and readiness request'
  try {
    // Allow cold startup separately. Once Fetch starts, its own 10s deadline
    // applies. A cancelled request resolves response() to null, without a retry.
    const startup = { timeout: 30000 }
    const [request, document] = await Promise.all([
      page.waitForRequest(url, startup),
      page.goto(origin, startup),
    ])
    phase = 'document'
    assert.equal(document.status(), 200)
    assert.equal(document.headers()['cache-control'], 'no-store')
    assert.equal(document.headers()['referrer-policy'], 'no-referrer')
    phase = 'readiness response'
    const probe = await request.response()
    stats.status = probe?.status() ?? null
    assert.equal(stats.status, 200)
    assert.equal(probe.headers()['cache-control'], 'no-store')
    phase = 'root content'
    assert.equal(await page.evaluate(() => window.isSecureContext), true)
    await heading.waitFor()
    await page.getByRole('status').filter({ hasText: 'Сервис доступен' }).waitFor()
  } catch {
    // Browser errors and request URLs can contain private values.
    const visible = await heading.isVisible().catch(() => false)
    throw new Error('Root readiness failed: ' + JSON.stringify({ phase, visible, ...stats }))
  } finally {
    for (const [event, listener] of Object.entries(listeners)) page.off(event, listener)
  }
}
