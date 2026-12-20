import { createServer } from 'vite'
import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { mkdtemp, rm } from 'node:fs/promises'
import { checkTypography } from './test/browser/grid.mjs'
import { observeReadiness, openRoot } from './test/browser/readiness.mjs'
import assert from 'node:assert/strict'

export async function smoke(checkActivation, { blockFonts = false } = {}) {
  const expected = new URL(process.env.APP_ORIGIN)
  assert.equal(expected.protocol, 'https:')
  const cacheDir = await mkdtemp(resolve('apps/web/node_modules/.vite-e2e-'))
  try {
    await runJourney(expected, cacheDir, checkActivation, blockFonts)
  } finally {
    // Never touch the developer's Vite cache or a sibling server's files.
    await rm(cacheDir, { recursive: true, force: true, maxRetries: 3 })
  }
}

async function runJourney(expected, cacheDir, checkActivation, blockFonts) {
  const trace = { forwarded: 0, upstream: null }
  const web = await createServer({
    root: resolve('apps/web'),
    cacheDir,
    plugins: [observeReadiness(trace)],
    // Vite merges these with the four lazy dependencies in vite.config.ts.
    optimizeDeps: {
      noDiscovery: true,
      include: ['react', 'react-dom/client', 'react/jsx-dev-runtime', '@tanstack/react-query', '@tanstack/react-router'],
    },
    server: { port: Number(expected.port) },
  })
  try {
    await web.listen()
    const origin = web.resolvedUrls.local[0]
    assert.ok(origin === expected.origin + '/', 'Unexpected HTTPS application origin')
    assert.equal(web.config.server.strictPort, true)
    assert.equal(web.config.server.watch, null)
    assert.notEqual(web.config.server.ws, false)
    // Providers are imported dynamically and are outside the entry's static crawl.
    const client = web.environments.client
    await Promise.all(['/src/main.tsx', '/src/app/providers.tsx'].map(url => client.transformRequest(url)))
    await client.waitForRequestsIdle()
    const browser = await chromium.launch()
    try {
      const page = await browser.newPage()
      page.setDefaultTimeout(8000)
      if (blockFonts) await page.route(/\.woff2?(?:\?|$)/, route => route.abort())
      await openRoot(page, origin, trace)
      await checkTypography(page)
      if (checkActivation) await checkActivation(page, origin)
    } finally { await browser.close() }
  } finally { await web.close() }
}
