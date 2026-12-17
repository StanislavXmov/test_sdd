/* eslint-disable security/detect-non-literal-fs-filename -- fixed manifest list and privately generated fixture directory */
import { expect, test } from 'vitest'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

test('clean frozen install, type error, failed gate and manifest drift', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rooms-install-'))
  const files = ['package.json', 'pnpm-workspace.yaml', 'pnpm-lock.yaml', '.tools/package.json',
    '.tools/package-lock.json', 'apps/api/package.json', 'apps/web/package.json', 'packages/contracts/package.json',
    'scripts/verify.mjs']
  function run(...args) {
    return spawnSync(process.execPath, [process.env.npm_execpath, ...args], { cwd: dir, encoding: 'utf8' })
  }
  const install = () => run('install', '--frozen-lockfile', '--offline')
  try {
    for (const file of files) {
      mkdirSync(dirname(join(dir, file)), {recursive: true})
      writeFileSync(join(dir, file), readFileSync(file))
    }
    const clean = install()
    expect(clean.status, clean.stderr + clean.stdout).toBe(0)
    for (const file of files) expect(readFileSync(join(dir, file), 'utf8')).toBe(readFileSync(file, 'utf8'))
    expect(existsSync(join(dir, '.tools/node_modules'))).toBe(false)
    writeFileSync(join(dir, 'bad.ts'), 'const value: number = "broken"')
    const manifest = JSON.parse(readFileSync('package.json', 'utf8'))
    manifest.scripts.lint = 'node -v'
    manifest.scripts.typecheck = 'tsc --noEmit --skipLibCheck bad.ts'
    writeFileSync(join(dir, 'package.json'), JSON.stringify(manifest))
    const failure = run('verify')
    expect(failure.status).toBe(1)
    expect(failure.stdout + failure.stderr).toContain('TS2322')
    expect(failure.stderr + failure.stdout).toContain('Failed gate: typecheck')
    manifest.devDependencies.typescript = '0.0.1'
    writeFileSync(join(dir, 'package.json'), JSON.stringify(manifest))
    const drift = install()
    expect(drift.status).not.toBe(0)
    expect(drift.stdout + drift.stderr).toMatch(/OUTDATED_LOCKFILE|outdated lockfile/i)
    expect(readFileSync(join(dir, 'pnpm-lock.yaml'), 'utf8')).toBe(readFileSync('pnpm-lock.yaml', 'utf8'))
  } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 3 }) }
}, 120000)
