import { test, expect } from 'vitest'
import { randomUUID } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import request from 'supertest'
import { createApi } from '../../dist/app.module.js'
import contracts from '@rooms/contracts'
import { withDatabase } from '../fixtures/database.mjs'
import { auditScenarios } from './audit-database.mjs'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate as applyBaseline } from 'drizzle-orm/node-postgres/migrator'
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

async function baseline(pool) {
  const dir = mkdtempSync(join(tmpdir(), 'rooms-baseline-'))
  try {
    const journal = JSON.parse(readFileSync('apps/api/drizzle/meta/_journal.json', 'utf8'))
    journal.entries = journal.entries.slice(0, 2)
    /* eslint-disable security/detect-non-literal-fs-filename -- fixed names inside the unique test directory */
    mkdirSync(join(dir, 'meta'))
    writeFileSync(join(dir, 'meta/_journal.json'), JSON.stringify(journal))
    /* eslint-enable security/detect-non-literal-fs-filename */
    copyFileSync('apps/api/drizzle/0000_rooms.sql', join(dir, '0000_rooms.sql'))
    copyFileSync('apps/api/drizzle/0001_audit.sql', join(dir, '0001_audit.sql'))
    await applyBaseline(drizzle(pool), { migrationsFolder: dir })
  } finally {
    rmSync(dir, { recursive: true })
  }
}

async function privileges(runtime, migrate) {
  const insert = `INSERT INTO rooms.audit_events(operation_id,actor_kind,user_id,action,object_type,outcome)
    VALUES(gen_random_uuid(),$1,$2,'test.created','test',$3) RETURNING *`
  for (const values of [['USER', randomUUID(), 'SUCCESS'], ['CLI', randomUUID(), 'DENIED'], ['SYSTEM', null, 'INVALID']]) {
    await expect(runtime.query(insert, values)).rejects.toMatchObject({code: '23514'})
  }
  const row = (await runtime.query(insert, ['SYSTEM', null, 'SUCCESS'])).rows[0]
  migrate()
  for (const sql of [
    "UPDATE rooms.audit_events SET action='changed'", 'DELETE FROM rooms.audit_events',
    'TRUNCATE rooms.audit_events', 'ALTER TABLE rooms.audit_events ADD extra text',
    'DROP TABLE rooms.audit_events', 'SET ROLE postgres', 'CREATE TABLE rooms.extra(id int)'
  ]) await expect(runtime.query(sql)).rejects.toMatchObject({code: '42501'})
  expect((await runtime.query('SELECT * FROM rooms.audit_events WHERE event_id=$1',[row.event_id])).rows).toEqual([row])
  expect((await runtime.query("SELECT action FROM rooms.audit_events WHERE action='prior'")).rowCount).toBe(1)
}

test('isolated migrations, outage, recovery and audit', () => withDatabase(async ({ db, pool, runtime, url }) => {
  const api = await createApi(runtime)
  try {
    await api.init()
    expect((await pool.query("SELECT to_regnamespace('rooms') AS name")).rows[0].name).toBeNull()
    const migrate = (target = url) => execFileSync(process.execPath, ['apps/api/dist/infrastructure/database/migrate.js'], {
      env: { ...process.env, MIGRATION_DATABASE_URL: target }
    })
    await pool.query('CREATE DATABASE fresh')
    migrate(url.replace(/postgres$/, 'fresh'))
    await baseline(pool)
    await pool.query('CREATE TABLE rooms.sentinel AS SELECT 42 AS value')
    await runtime.query("INSERT INTO rooms.audit_events(operation_id,actor_kind,action,object_type,outcome) VALUES(gen_random_uuid(),'SYSTEM','prior','test','SUCCESS')")
    migrate()
    expect((await runtime.query('SELECT action FROM rooms.audit_events')).rows).toEqual([{ action: 'prior' }])
    await privileges(runtime, migrate)
    expect((await pool.query('TABLE rooms.sentinel')).rows).toEqual([{value:42}])
    expect((await pool.query('SELECT created_at FROM drizzle.__drizzle_migrations ORDER BY created_at')).rows)
      .toEqual(['1797523200000','1797638400000','1797724800000','1797724801000'].map(created_at => ({created_at})))

    await auditScenarios(pool, runtime)
    const check = async (path, code, schema) => {
      const res = await request(api.getHttpServer()).get('/api/health/' + path)
        .expect(code).expect('Cache-Control', /no-store/)
      schema.parse(res.body)
    }
    await check('ready', 200, contracts.Ready)
    const client = await runtime.connect()
    client.release(true)
    execFileSync('docker', ['pause', db.getId()])
    try {
      await check('live', 200, contracts.Live)
      await check('ready', 503, contracts.Unavailable)
    } finally { execFileSync('docker', ['unpause', db.getId()]) }
    await check('ready', 200, contracts.Ready)
  } finally {
    await api.close()
  }
}), 120000)
