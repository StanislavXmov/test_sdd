import { createServer, preview } from 'vite'
import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { access, mkdtemp, rm } from 'node:fs/promises'
import { checkTypography } from './test/browser/grid.mjs'
import { observeReadiness, openRoot } from './test/browser/readiness.mjs'
import assert from 'node:assert/strict'

export async function smoke(checkActivation, { blockFonts = false, development = false } = {}) {
  const expected = new URL(process.env.APP_ORIGIN)
  assert.equal(expected.protocol, 'https:')
  const port = Number(expected.port)
  const trace = { forwarded: 0, upstream: null }
  const config = {
    root: resolve('apps/web'),
    plugins: [observeReadiness(trace)],
    server: { port },
  }
  const visit = async web => {
    const origin = web.resolvedUrls.local[0]
    assert.equal(origin, expected.origin + '/')
    const browser = await chromium.launch()
    try {
      const page = await browser.newPage()
      page.setDefaultTimeout(8000)
      if (blockFonts) await page.route(/\.woff2?(?:\?|$)/, route => route.abort())
      await openRoot(page, origin, trace)
      const entries = await page.locator('script[type="module"][src]').evaluateAll(scripts =>
        scripts.map(script => new URL(script.src).pathname))
      assert.ok(development ? entries.includes('/src/main.tsx') : entries.some(path => path.startsWith('/assets/')),
        'Unexpected application entry point')
      await checkTypography(page)
      if (checkActivation) await checkActivation(page, origin)
    } finally { await browser.close() }
  }

  if (!development) {
    // Serve the build produced by pnpm verify. Never silently fall back to source.
    await access('apps/web/dist/index.html')
    const web = await preview({ ...config, preview: { port } })
    try {
      await visit(web)
      return
    } finally { await web.close() }
  }

  const cacheDir = await mkdtemp(resolve('apps/web/node_modules/.vite-e2e-'))
  try {
    await runDevelopment(config, cacheDir, visit)
  } finally {
    // Never touch the developer's Vite cache or a sibling server's files.
    await rm(cacheDir, { recursive: true, force: true, maxRetries: 3 })
  }
}

async function runDevelopment(config, cacheDir, visit) {
  const web = await createServer({
    ...config,
    cacheDir,
    // Vite merges these with the four lazy dependencies in vite.config.ts.
    optimizeDeps: {
      noDiscovery: true,
      include: ['react', 'react-dom/client', 'react/jsx-dev-runtime', '@tanstack/react-query', '@tanstack/react-router'],
    },
    mode: 'development',
  })
  try {
    await web.listen()
    assert.equal(web.config.server.strictPort, true)
    assert.equal(web.config.server.watch, null)
    assert.notEqual(web.config.server.ws, false)
    // Providers are imported dynamically and are outside the entry's static crawl.
    const client = web.environments.client
    await Promise.all(['/src/main.tsx', '/src/app/providers.tsx'].map(url => client.transformRequest(url)))
    await client.waitForRequestsIdle()
    await visit(web)
  } finally { await web.close() }
}
