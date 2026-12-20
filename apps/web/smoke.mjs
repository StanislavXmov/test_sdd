import { createServer } from 'vite'
import { chromium } from 'playwright'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

export async function smoke(checkActivation, { blockFonts = false } = {}) {
  const expected = new URL(process.env.APP_ORIGIN)
  assert.equal(expected.protocol, 'https:')
  const web = await createServer({ root: resolve('apps/web'), server: { port: Number(expected.port) } })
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
      const ready = page.waitForResponse(origin + 'api/health/ready')
      const document = await page.goto(origin)
      assert.equal(document.status(), 200)
      assert.equal(document.headers()['cache-control'], 'no-store')
      assert.equal(document.headers()['referrer-policy'], 'no-referrer')
      const probe = await ready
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
