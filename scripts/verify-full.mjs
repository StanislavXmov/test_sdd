import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'

const scanner = 'zricethezav/gitleaks:v8.24.2'
const browser = 'mcr.microsoft.com/playwright:v1.66.0-noble'
const pnpm = process.env.npm_execpath
const openspec = '.tools/node_modules/@fission-ai/openspec/bin/openspec.js'
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', windowsHide: true }).trimEnd()
const report = {
  started: new Date().toISOString(), revision: git('rev-parse', 'HEAD'),
  platform: process.platform, node: process.version, scanner, browser, gates: [],
}

function gate(command, executable, args, enabled = true) {
  const entry = { command, result: 'skipped' }
  report.gates.push(entry)
  if (!enabled) return false
  console.log('\nChecking', command)
  const result = spawnSync(executable, args, {
    stdio: 'inherit', windowsHide: true, env: { ...process.env, OPENSPEC_TELEMETRY: '0' },
  })
  entry.exit = result.status
  entry.result = result.status === 0 ? 'passed' : 'failed'
  if (result.error) entry.error = result.error.code
  if (result.signal) entry.signal = result.signal
  return result.status === 0
}

// Include current edits and new source files. Keep ignored local configuration,
// dependency trees and private material out of the scan directory.
function sourceDigest(destination) {
  const hash = createHash('sha256')
  const paths = git('ls-files', '-z', '--cached', '--others', '--exclude-standard')
  for (const name of paths.split('\0').filter(Boolean).sort()) {
    if (name.split('/').includes('..') || !resolve(name).startsWith(resolve('.') + sep)) {
      throw new Error('Unexpected Git path')
    }
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- repository paths returned by Git
    const info = lstatSync(name, { throwIfNoEntry: false })
    if (!info) continue // A tracked file deleted from the working tree.
    if (!info.isFile()) throw new Error('Expected regular repository files')
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- regular file under the repository root
    const data = readFileSync(name)
    hash.update(name).update('\0').update(createHash('sha256').update(data).digest())
    if (destination) {
      const file = join(destination, name)
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- private temporary scan tree
      mkdirSync(dirname(file), { recursive: true })
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- exclusive creation inside the scan tree
      writeFileSync(file, data, { flag: 'wx', mode: 0o600 })
    }
  }
  return hash.digest('hex')
}

function scanSource() {
  const parent = resolve(tmpdir())
  const snapshot = mkdtempSync(join(parent, 'rooms-source-'))
  try {
    report.source = sourceDigest(snapshot)
    gate('gitleaks dir /source --redact', 'docker', [
      'run', '--rm', '--network', 'none', '-v', snapshot + ':/source:ro', scanner, 'dir', '/source', '--redact',
    ])
  } finally {
    // Remove only this run's private scan tree.
    if (dirname(snapshot) !== parent || !snapshot.startsWith(join(parent, 'rooms-source-'))) {
      throw new Error('Unexpected temporary scan directory')
    }
    rmSync(snapshot, { recursive: true, force: true, maxRetries: 3 })
  }
}

function linuxGrid(verified) {
  const inputs = [
    'package.json', 'pnpm-workspace.yaml', 'pnpm-lock.yaml', 'apps/api/package.json',
    'packages/contracts/package.json', 'apps/web/package.json', 'apps/web/catalog.mjs',
    'apps/web/smoke.mjs', 'apps/web/test/browser/grid.mjs', 'apps/web/baselines', 'apps/web/storybook-static',
  ]
  mkdirSync('test-results/grid', { recursive: true })
  gate('Linux pnpm storybook:test (20 approved PNGs)', 'docker', [
    'run', '--rm', '--init', '--platform', 'linux/amd64', '--shm-size=1g', '-w', '/workspace',
    ...inputs.flatMap(file => ['--mount', 'type=bind,src=' + resolve(file) + ',dst=/workspace/' + file + ',readonly']),
    '-v', resolve('test-results/grid') + ':/workspace/test-results/grid', browser, 'sh', '-ec',
    [
      'npm install --prefix /opt/tools --ignore-scripts --no-audit --no-fund node-linux-x64@22.24.0 pnpm@11.1.1',
      'export PATH=/opt/tools/node_modules/node-linux-x64/bin:/opt/tools/node_modules/.bin:$PATH',
      'pnpm install --frozen-lockfile --ignore-scripts --filter rooms --filter @rooms/web',
      'pnpm storybook:test',
    ].join('\n'),
  ], verified)
}

try {
  if (!pnpm || !existsSync(openspec)) throw new Error('Use pnpm verify:full after the README tool setup')
  const installed = gate('pnpm install --frozen-lockfile', process.execPath, [pnpm, 'install', '--frozen-lockfile'])
  if (existsSync('openspec/changes/bootstrap-admin-account/tasks.md')) {
    gate('openspec validate bootstrap-admin-account --strict', process.execPath, [openspec, 'validate', 'bootstrap-admin-account', '--strict'])
  }
  gate('openspec validate --all --strict', process.execPath, [openspec, 'validate', '--all', '--strict'])
  gate('gitleaks git /repo --redact', 'docker', [
    'run', '--rm', '--network', 'none', '--mount', 'type=bind,src=' + resolve('.git') + ',dst=/repo/.git,readonly',
    '-e', 'GIT_CONFIG_COUNT=1', '-e', 'GIT_CONFIG_KEY_0=safe.directory', '-e', 'GIT_CONFIG_VALUE_0=/repo',
    scanner, 'git', '/repo', '--redact',
  ])
  scanSource()
  gate('pnpm audit --audit-level high', process.execPath, [pnpm, 'audit', '--audit-level', 'high'])
  const verified = gate('pnpm verify', process.execPath, [pnpm, 'verify'], installed)
  if (process.platform !== 'linux') linuxGrid(verified)
  report.unchanged = report.revision === git('rev-parse', 'HEAD') && report.source === sourceDigest()
} finally {
  report.finished = new Date().toISOString()
  mkdirSync('test-results', { recursive: true })
  const output = 'test-results/verification-' + Date.parse(report.started) + '.json'
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- fixed directory and numeric timestamp
  writeFileSync(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' })
  console.table(report.gates)
  console.log('Verification summary:', output, 'HEAD:', report.revision, 'unchanged:', report.unchanged)
  if (!report.unchanged || report.gates.some(gate => gate.result !== 'passed')) process.exitCode = 1
}
