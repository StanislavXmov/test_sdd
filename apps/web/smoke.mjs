import { createServer } from 'vite'
import { chromium } from 'playwright'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

export async function smoke(checkActivation, { blockFonts = false } = {}) {
  const expected = new URL(process.env.APP_ORIGIN)
  assert.equal(expected.protocol, 'https:')
  const web = await createServer({
    root: resolve('apps/web'),
    // File changes during parallel tests must not reload the document mid-navigation.
    server: { port: Number(expected.port), hmr: false, ws: false },
  })
  try {
    await web.listen()
    const origin = web.resolvedUrls.local[0]
    assert.ok(origin === expected.origin + '/', 'Unexpected HTTPS application origin')
    assert.equal(web.config.server.strictPort, true)
    const browser = await chromium.launch()
    try {
      const page = await browser.newPage()
      page.setDefaultTimeout(8000)
      if (blockFonts) await page.route(/\.woff2?(?:\?|$)/, route => route.abort())
      // Cold Vite transforms precede the first probe. Observe both promises from
      // the start so a navigation failure cannot leave an unhandled timeout.
      const startup = { timeout: 30000 }
      const [probe, document] = await Promise.all([
        page.waitForResponse(origin + 'api/health/ready', startup),
        page.goto(origin, startup),
      ])
      assert.equal(document.status(), 200)
      assert.equal(document.headers()['cache-control'], 'no-store')
      assert.equal(document.headers()['referrer-policy'], 'no-referrer')
      assert.equal(probe.status(), 200)
      assert.equal(probe.headers()['cache-control'], 'no-store')
      assert.equal(await page.evaluate(() => window.isSecureContext), true)
      await page.getByRole('heading', { name: 'Переговорные' }).waitFor()
      await page.getByRole('status').filter({ hasText: 'Сервис доступен' }).waitFor()
      await checkTypography(page)
      if (checkActivation) await checkActivation(page, origin)
    } finally { await browser.close() }
  } finally { await web.close() }
}

export async function checkTypography(page) {
  for (const [selector, family, weight] of [['.display', 'Space Grotesk', '700'], ['.label', 'Inter', '500']]) {
    const style = await page.locator(selector).first().evaluate(node => {
      const { color, fontFamily, fontWeight } = getComputedStyle(node)
      return [color, fontFamily.split(',')[0].replaceAll('"', ''), fontWeight]
    })
    assert.deepEqual(style, ['rgb(16, 16, 16)', family, weight])
  }
}
