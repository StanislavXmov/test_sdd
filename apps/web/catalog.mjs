import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { preview } from 'vite'
import { chromium } from 'playwright'
import axe from 'axe-core'
import { checkTypography } from './smoke.mjs'

const ids = [
  'grid--foundations',
  ...['default','hover','focus','disabled','pending'].map(state => 'grid-button--' + state),
  ...['default','focused','error','disabled'].map(state => 'grid-field--' + state),
]

async function foundations(page, blocked) {
  await checkTypography(page)
  const expected = {}
  for (const [name, hex, ...aliases] of [
    ['white','ffffff','canvas','inverse'], ['ink','101010','ink'],
    ['orange','ff4f24','accent'], ['orange-deep','c52f0d','accent-hover'],
    ['gray-50','f5f5f3','surface'], ['gray-100','e9e9e7','surface-strong'],
    ['gray-300','c6c6c2','line'], ['gray-500','72726f','disabled'],
    ['gray-700','555551','muted'], ['orange-50','fff0ea','accent-soft'],
    ['red','b52d22','danger'], ['green','246746','success'],
  ]) {
    expected['color-grid-' + name] = [name, '#' + hex.toUpperCase(), '#' + hex]
    for (const alias of aliases) expected['color-' + alias] = ['color/' + alias, name, '#' + hex]
  }
  for (const [key, n] of Object.entries({
    ...Object.fromEntries([0,2,4,8,12,16,24,32,48,64].map(n => ['spacing-space-' + n, n])),
    'radius-control': 0, 'radius-round': 999, 'border-default': 1, 'border-focus': 2,
    'spacing-control-sm': 32, 'spacing-control-md': 40, 'spacing-control-lg': 48, 'spacing-icon': 16,
  })) Object.assign(expected, { [key]: [key.replace(/^spacing-/, ''), n + 'px', n + 'px'] })
  const actual = await page.locator('[data-token]').evaluateAll(rows => {
    const ctx = document.createElement('canvas').getContext('2d')
    return Object.fromEntries(rows.map(row => {
      const key = row.dataset.token
      let value = getComputedStyle(row).getPropertyValue('--' + key).trim()
      if (key.startsWith('color-')) {
        ctx.fillStyle = value
        value = ctx.fillStyle
      }
      return [key, [row.firstChild.textContent, row.lastChild.textContent, value]]
    }))
  })
  assert.deepEqual(actual, expected)
  const fonts = await page.evaluate(() => Array.from(document.fonts)
    .filter(f => f.status === 'loaded').map(f => f.family.replaceAll('"', '')))
  assert.deepEqual([...new Set(fonts)].sort(), blocked ? [] : ['IBM Plex Mono','Inter','Space Grotesk'])
  const samples = page.locator('section p')
  assert.equal(await samples.count(), 4)
  for (const sample of await samples.allTextContents()) assert.match(sample, /Ё.*ё.*12.*09:00/)
  // Compare each glyph with Chromium's missing-character rendering at the same size.
  const missing = await samples.evaluateAll(nodes => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const ctx = canvas.getContext('2d')
    function glyph(char) {
      ctx.clearRect(0, 0, 64, 64)
      ctx.fillText(char, 4, 44)
      return canvas.toDataURL()
    }
    return nodes.flatMap(node => {
      const style = getComputedStyle(node)
      ctx.font = style.fontWeight + ' 32px ' + style.fontFamily
      const tofu = glyph('\uFFFF')
      return [...new Set(node.textContent)].filter(char => char.trim() && glyph(char) === tofu)
    })
  })
  assert.deepEqual(missing, [])
}

async function interact(page, id) {
  const button = id.includes('button')
  const control = page.getByRole(button ? 'button' : 'textbox')
  const style = prop => control.evaluate((node, key) => getComputedStyle(node).getPropertyValue(key), prop)
  assert.equal(await style('height'), '40px')
  if (button) {
    assert.equal(await page.getByRole('button', { name: 'Продолжить' }).count(), 1)
    assert.equal(await style('width'), '292px')
  }
  if (id.endsWith('disabled') || id.endsWith('pending')) {
    assert.ok(await control.isDisabled())
    if (id.endsWith('pending')) assert.equal(await page.getByRole('status').innerText(), 'Выполняется…')
    await page.keyboard.press('Tab')
    await control.click({ force: true })
    assert.ok(await control.evaluate(node => node !== document.activeElement))
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    await page.keyboard.insertText('Тест')
    if (button) assert.equal(await page.locator('main p').innerText(), 'Нажатий — 0')
    else assert.equal(await control.inputValue(), 'Ёлки и клёны')
    return
  }
  if (id.endsWith('hover')) {
    assert.equal(await style('background-color'), 'rgb(16, 16, 16)')
    return
  }
  if (id.endsWith('default')) await page.keyboard.press('Tab')
  else await control.focus()
  assert.ok(await control.evaluate(node => node === document.activeElement))
  assert.equal(await style('outline-width'), '2px')
  assert.notEqual(await style('outline-style'), 'none')
  if (button) {
    const accent = 'rgb(255, 79, 36)'
    assert.equal(await style('background-color'), accent)
    await control.hover()
    assert.equal(await style('background-color'), 'rgb(16, 16, 16)')
    assert.equal(await style('color'), 'rgb(255, 255, 255)')
    await page.mouse.move(0, 0)
    assert.equal(await style('background-color'), accent)
    for (const [key, count] of [['Enter', 1], ['Space', 2]]) {
      await page.keyboard.press(key)
      await page.getByText('Нажатий — ' + count).waitFor()
    }
  } else {
    const error = id.endsWith('error')
    assert.equal(await control.getAttribute('aria-invalid'), String(error))
    assert.equal(await style('border-color'), error ? 'rgb(181, 45, 34)' : 'rgb(255, 79, 36)')
    await control.blur()
    await page.locator('label').click()
    await page.keyboard.press('Control+a')
    await page.keyboard.insertText('Съёмка')
    assert.equal(await control.inputValue(), 'Съёмка')
  }
}

async function review(browser, origin, id, width, blocked) {
  const page = await browser.newPage({ viewport: { width, height: 900 } })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/api/')) errors.push(request.url())
  })
  if (blocked) await page.route(/\.woff2?$/, route => route.abort())
  await page.goto(origin + 'iframe.html?viewMode=story&id=' + id)
  const main = page.locator('#storybook-root main')
  await main.waitFor()
  if (id.endsWith('focus') || id.endsWith('focused')) {
    await main.locator(':focus-visible').waitFor()
  }
  await page.evaluate(() => document.fonts.ready)
  const layout = await main.evaluate(root => {
    const nodes = [...root.querySelectorAll('h1,p,label,input,button,[role=status]')]
    return document.documentElement.scrollWidth <= innerWidth && nodes.every((node, i) => {
      const rect = node.getBoundingClientRect()
      return rect.width > 0 && node.scrollWidth <= node.clientWidth + 1 &&
        node.scrollHeight <= node.clientHeight + 1 && nodes.slice(i + 1).every(other => {
          const b = other.getBoundingClientRect()
          return b.left >= rect.right || b.right <= rect.left || b.top >= rect.bottom || b.bottom <= rect.top
        })
    })
  })
  assert.ok(layout, 'Clipped or overlapping copy')
  await page.addScriptTag({ content: axe.source })
  const violations = await page.evaluate(async () => (await window.axe.run('main')).violations.map(v => [v.id, v.nodes.map(n => n.failureSummary)]))
  assert.deepEqual(violations, [])
  if (process.platform === 'linux' && !blocked && [360,1440].includes(width)) {
    const name = `${id}-${width}.png`
    const actual = await page.screenshot({ fullPage: true, animations: 'disabled' })
    const capture = process.argv.includes('--capture')
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- fixed story IDs and viewport widths
    if (capture || !actual.equals(readFileSync('apps/web/baselines/' + name))) {
      mkdirSync('test-results/grid', { recursive: true })
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- same fixed filename, separate output directory
      writeFileSync('test-results/grid/' + name, actual)
      if (!capture) assert.fail('GRID visual mismatch: test-results/grid/' + name)
    }
  }
  if (id === 'grid--foundations') await foundations(page, blocked)
  else await interact(page, id)
  assert.deepEqual(errors, [])
  await page.close()
}

if (process.argv.includes('--capture')) assert.equal(process.platform, 'linux')
const server = await preview({ configFile: false, build: { outDir: 'apps/web/storybook-static' },
  preview: { host: '127.0.0.1', port: 0 } })
try {
  const origin = server.resolvedUrls.local[0]
  const index = await (await fetch(origin + 'index.json')).json()
  assert.deepEqual(Object.keys(index.entries).sort(), ids.toSorted())
  const browser = await chromium.launch()
  try {
    for (const width of [360,768,1024,1440]) {
      for (const blocked of [false,true]) {
        for (const id of ids) {
          try { await review(browser, origin, id, width, blocked) }
          catch (error) { console.error({ id, width, blocked }); throw error }
        }
        console.log('GRID passed', { width, blocked, examples: ids.length })
      }
    }
  } finally { await browser.close() }
} finally { await server.close() }
