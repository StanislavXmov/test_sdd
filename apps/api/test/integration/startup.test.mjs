import { test, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import contracts from '@rooms/contracts'
import { readFileSync } from 'node:fs'

test('strict health responses and OpenAPI snapshot', () => {
  const snapshot = JSON.parse(readFileSync('packages/contracts/openapi.json', 'utf8'))
  expect(contracts.document).toEqual(snapshot)
  delete snapshot.paths['/api/health/ready'].get.responses['503']
  expect(contracts.document).not.toEqual(snapshot)
  for (const [schema, status] of [[contracts.Live,'ok'], [contracts.Ready,'ready'], [contracts.Unavailable,'unavailable']]) {
    expect(schema.safeParse({ status, extra: true }).success).toBe(false)
    expect(schema.safeParse({ status: 'invalid' }).success).toBe(false)
  }
})

test.each(['', 'synthetic-marker', 'https://synthetic-marker.invalid',
  'postgres://rooms:synthetic-marker@localhost/rooms',
  'postgres://rooms_runtime:synthetic-marker@localhost/rooms?user=rooms'
])('reject invalid settings %s', value => {
  const system = Object.entries(process.env).filter(([key]) =>
    ['SYSTEMROOT','WINDIR','PATH','TEMP','TMP','USERPROFILE','HOME'].includes(key.toUpperCase()))
  const env = {
    ...Object.fromEntries(system),
    APP_ORIGIN: 'https://127.0.0.1:5173',
    CSRF_SIGNING_KEY: 'a1'.repeat(32),
    RATE_LIMIT_KEY: 'b2'.repeat(32),
  }
  if (value) env.DATABASE_URL = value
  const result = spawnSync(process.execPath, ['apps/api/dist/main.js'], {
    env, encoding: 'utf8', timeout: 30000, windowsHide: true,
  })
  expect({ error: result.error?.code, signal: result.signal, status: result.status })
    .toEqual({ error: undefined, signal: null, status: 1 })
  expect(result.stderr).toContain('DATABASE_URL')
  expect(result.stdout + result.stderr).not.toContain('synthetic-marker')
}, 35000)

test.each(['', 'synthetic-marker', 'postgres://rooms_runtime:synthetic-marker@localhost/rooms',
  'postgres://rooms:synthetic-marker@127.0.0.1:1/rooms'
])('invalid or unreachable migration target is redacted %s', value => {
  const env = { ...process.env, MIGRATION_DATABASE_URL: value }
  const result = spawnSync(process.execPath, ['apps/api/dist/infrastructure/database/migrate.js'], { env, encoding: 'utf8' })
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('Migration failed')
  expect(result.stderr + result.stdout).not.toContain('synthetic-marker')
}, 15000)
