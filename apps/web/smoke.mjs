import { createServer } from 'vite'
import { chromium } from 'playwright'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

export async function smoke() {
  const web = await createServer({ root: resolve('apps/web'), server: { port: 0 } })
  await web.listen()
  try {
    const browser = await chromium.launch()
    try {
      const page = await browser.newPage()
      const origin = web.resolvedUrls.local[0]
      const ready = page.waitForResponse(origin + 'api/health/ready')
      await page.goto(origin)
      assert.equal((await ready).status(), 200)
      await page.getByRole('heading', { name: 'Переговорные' }).waitFor()
      await page.getByRole('status').filter({ hasText: 'Сервис доступен' }).waitFor()
      await checkTypography(page)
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
