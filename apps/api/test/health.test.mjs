import { test, expect, vi, afterEach } from 'vitest'
import { spawnSync } from 'node:child_process'
import { probe } from '../dist/health.js'
import contracts from '@rooms/contracts'
import { readFileSync } from 'node:fs'

afterEach(() => vi.useRealTimers())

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
  const env = { ...process.env }
  if (value) env.DATABASE_URL = value
  else delete env.DATABASE_URL
  const result = spawnSync(process.execPath, ['apps/api/dist/main.js'], { env, encoding: 'utf8', timeout: 10000 })
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('DATABASE_URL')
  expect(result.stdout + result.stderr).not.toContain('synthetic-marker')
}, 15000)

test.each(['', 'synthetic-marker', 'postgres://rooms_runtime:synthetic-marker@localhost/rooms',
  'postgres://rooms:synthetic-marker@127.0.0.1:1/rooms'
])('invalid or unreachable migration target is redacted %s', value => {
  const env = { ...process.env, MIGRATION_DATABASE_URL: value }
  const result = spawnSync(process.execPath, ['apps/api/dist/migrate.js'], { env, encoding: 'utf8' })
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('Migration failed')
  expect(result.stderr + result.stdout).not.toContain('synthetic-marker')
}, 15000)

test.each([500, 2200])('deadline includes %i ms acquisition', async delay => {
  vi.useFakeTimers()
  const release = vi.fn()
  const query = vi.fn(() => new Promise(() => {}))
  const connect = () => new Promise(resolve => setTimeout(() => resolve({ release, query }), delay))
  const done = vi.fn()
  const result = probe({ connect }).then(done)
  await vi.advanceTimersByTimeAsync(1999)
  expect(done).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(done).toHaveBeenCalledWith(false)
  await vi.advanceTimersByTimeAsync(200)
  await result
  expect(release).toHaveBeenCalledExactlyOnceWith(true)
  expect(query).toHaveBeenCalledTimes(delay < 2000 ? 1 : 0)
})
