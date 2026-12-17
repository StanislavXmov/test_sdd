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
      await page.getByText('Сервис доступен').waitFor()
    } finally { await browser.close() }
  } finally { await web.close() }
}
