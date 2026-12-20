import assert from 'node:assert/strict'
import axe from 'axe-core'

export const gridWidths = [360, 768, 1024, 1440]

export async function checkGlyphs(samples) {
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

export async function checkLayout(page, main) {
  await page.evaluate(() => document.fonts.ready)
  const issues = await main.evaluate(root => {
    // Report geometry only, keeping page text and form contents out of diagnostics.
    const nodes = [...root.querySelectorAll('h1,p,label,input,button,[role=status]')]
    const problems = []
    if (document.documentElement.scrollWidth > innerWidth) problems.push('horizontal scroll')
    nodes.forEach((node, i) => {
      const rect = node.getBoundingClientRect()
      const position = node.tagName + '[' + i + ']'
      if (!rect.width || !rect.height || node.scrollWidth > node.clientWidth + 1 ||
          node.scrollHeight > node.clientHeight + 1) {
        problems.push(`${position} clipped (scroll ${node.scrollWidth}×${node.scrollHeight}, client ${node.clientWidth}×${node.clientHeight})`)
      }
      nodes.slice(i + 1).forEach((other, offset) => {
        const b = other.getBoundingClientRect()
        if (b.left < rect.right && b.right > rect.left && b.top < rect.bottom && b.bottom > rect.top) {
          problems.push(position + ' overlaps ' + other.tagName + '[' + (i + offset + 1) + ']')
        }
      })
    })
    return problems
  })
  assert.deepEqual(issues, [], 'GRID at ' + page.viewportSize().width + 'px: ' + issues.join(', '))
  if (!await page.evaluate(() => Boolean(window.axe))) await page.addScriptTag({ content: axe.source })
  const violations = await page.evaluate(async () => (await window.axe.run('main')).violations.map(v =>
    [v.id, v.nodes.map(n => n.failureSummary)]))
  assert.deepEqual(violations, [])
}

export async function checkFocus(control) {
  assert.ok(await control.evaluate(node => {
    const style = getComputedStyle(node)
    const rect = node.getBoundingClientRect()
    const margin = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth)
    return node.matches(':focus-visible') && style.outlineWidth === '2px' &&
      style.outlineStyle !== 'none' && rect.left >= margin && rect.right <= innerWidth - margin &&
      rect.top >= margin && rect.bottom <= innerHeight - margin
  }), 'Expected a visible keyboard focus outline inside the viewport')
}

export async function checkApplicationGrid(page, blocked, passwordField) {
  const main = page.getByRole('main')
  const submit = page.getByRole('button', { name: 'Установить пароль' })
  for (const width of gridWidths) {
    await page.setViewportSize({ width, height: 900 })
    await checkLayout(page, main)
    if (passwordField) {
      if (width === gridWidths[0]) await page.keyboard.press('Tab')
      await checkFocus(passwordField)
      await page.keyboard.press('Tab')
      await checkFocus(submit)
      await page.keyboard.press('Shift+Tab')
      await checkFocus(passwordField)
    }
  }
  // The text and font families are shared across widths. Never inspect input values.
  await checkGlyphs(main.locator('h1, p, label, button'))
  const loaded = await page.evaluate(() => Array.from(document.fonts)
    .filter(font => font.status === 'loaded').map(font => font.family.replaceAll('"', '')))
  if (blocked) {
    assert.deepEqual(loaded, [])
  } else {
    assert.ok(loaded.includes('Inter'), 'Missing Inter for Russian text')
    if (passwordField) assert.ok(loaded.includes('IBM Plex Mono'), 'Missing GRID field font')
  }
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
