import { test, expect } from 'vitest'
import { GenericContainer, Wait } from 'testcontainers'
import { randomUUID } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import pg from 'pg'
import request from 'supertest'
import { createApi } from '../dist/health.js'
import contracts from '@rooms/contracts'
import { smoke } from '../../web/smoke.mjs'

test('isolated migrations, outage, recovery and browser', async () => {
  const password = randomUUID()
  const image = parse(readFileSync('compose.yaml', 'utf8')).services.db.image
  const db = await new GenericContainer(image)
    .withEnvironment({ POSTGRES_PASSWORD: password })
    .withExposedPorts(5432)
    .withWaitStrategy(Wait.forLogMessage('database system is ready to accept connections', 2))
    .start()
  const url = 'postgres://postgres:' + password + '@' + db.getHost() + ':' + db.getMappedPort(5432) + '/postgres'
  const pool = new pg.Pool({connectionString: url})
  const api = await createApi(pool)
  try {
    await api.listen(3000, '127.0.0.1')
    expect((await pool.query("SELECT to_regnamespace('rooms') AS name")).rows[0].name).toBeNull()
    const migrate = () => execFileSync(process.execPath, ['apps/api/dist/migrate.js'], {
      env: { ...process.env, DATABASE_URL: url }
    })
    migrate()
    await pool.query('CREATE TABLE rooms.sentinel AS SELECT 42 AS value')
    migrate()
    expect((await pool.query('TABLE rooms.sentinel')).rows).toEqual([{value:42}])
    expect((await pool.query('TABLE drizzle.__drizzle_migrations')).rowCount).toBe(1)

    const check = async (path, code, schema) => {
      const res = await request(api.getHttpServer()).get('/api/health/' + path)
        .expect(code).expect('Cache-Control', /no-store/)
      schema.parse(res.body)
    }
    await check('ready', 200, contracts.Ready)
    const client = await pool.connect()
    client.release(true)
    execFileSync('docker', ['pause', db.getId()])
    try {
      await check('live', 200, contracts.Live)
      await check('ready', 503, contracts.Unavailable)
    } finally { execFileSync('docker', ['unpause', db.getId()]) }
    await check('ready', 200, contracts.Ready)
    await smoke()
  } finally {
    await api.close()
    await pool.end()
    await db.stop()
  }
}, 120000)
