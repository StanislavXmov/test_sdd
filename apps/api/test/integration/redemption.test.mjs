import {test, expect, vi} from 'vitest'
import {randomUUID} from 'node:crypto'
import {verify} from '@node-rs/argon2'
import {drizzle} from 'drizzle-orm/node-postgres'
import {migrate} from 'drizzle-orm/node-postgres/migrator'
import {withDatabase} from '../fixtures/database.mjs'
import {createCli} from '../../dist/cli.module.js'
import {BootstrapAdminService} from '../../dist/modules/accounts/index.js'
import {createRequire} from 'node:module'

const {ActivationService}=createRequire(import.meta.url)('../../dist/modules/accounts/activation.service.js')

const address='alice@example.test'
const invalid={code:'INVALID_ACTIVATION_TOKEN'}
function journey(check) {
  return withDatabase(async({pool,runtime})=>{
    await migrate(drizzle(pool),{migrationsFolder:'apps/api/drizzle'})
    vi.stubEnv('APP_ORIGIN','https://127.0.0.1:5173')
    const cli=await createCli(runtime)
    try {
      const admin=cli.get(BootstrapAdminService)
      const issued=await admin.create('Alice','Test',address)
      const token=issued.url.split('#token=')[1]
      await check({admin,token,pool,service:cli.get(ActivationService)})
    } finally {await cli.close();vi.unstubAllEnvs()}
  })
}

test('repeated validation, rejected password, atomic audit rollback, one winner and replay',()=>journey(async({pool,token,admin,service})=>{
  const count=async()=>Number((await pool.query('SELECT count(*) FROM rooms.audit_events')).rows[0].count)
  await service.check(token)
  await service.check(token)
  expect(await count()).toBe(2)
  await expect(service.check('invalid')).rejects.toMatchObject(invalid)
  await expect(service.activate(token,'short')).rejects.toMatchObject({code:'PASSWORD_TOO_SHORT'})
  await pool.query("ALTER TABLE rooms.audit_events ADD CONSTRAINT refuse CHECK (action <> 'ACTIVATION_TOKEN_CONSUMED')")
  await expect(service.activate(token,randomUUID())).rejects.toThrow()
  await pool.query('ALTER TABLE rooms.audit_events DROP CONSTRAINT refuse')
  await service.check(token)
  expect((await pool.query("SELECT 1 FROM rooms.audit_events WHERE action='ACCOUNT_ACTIVATED' AND outcome='SUCCESS'")).rowCount).toBe(0)
  const passwords=[randomUUID(),randomUUID()]
  const attempts=await Promise.allSettled(passwords.map(p=>service.activate(token,p)))
  expect(attempts.filter(r=>r.status==='fulfilled')).toHaveLength(1)
  const row=(await pool.query('SELECT * FROM rooms.accounts')).rows[0]
  expect(row.status).toBe('ACTIVE')
  expect(row.version).toBe(2)
  expect(await verify(row.password_hash,passwords.at(attempts.findIndex(r=>r.status==='fulfilled')))).toBe(true)
  expect((await pool.query("SELECT 1 FROM rooms.audit_events WHERE actor_kind='ANONYMOUS' AND outcome='SUCCESS'")).rowCount).toBe(2)
  await expect(service.activate(token,randomUUID())).rejects.toMatchObject(invalid)
  await expect(admin.prepare(address,false)).rejects.toThrow()
  expect((await pool.query("SELECT 1 FROM rooms.audit_events WHERE action='ACTIVATION_TOKEN_VALIDATION' AND object_id IS NULL")).rowCount).toBe(1)
}),120000)

test('expiry between preliminary check and transaction leaves password unset',()=>journey(async({pool,token,service})=>{
  await service.check(token)
  await pool.query("UPDATE rooms.account_tokens SET issued_at=now()-interval '24 hours',expires_at=now()")
  await expect(service.check(token)).rejects.toMatchObject(invalid)
  await expect(service.activate(token,randomUUID())).rejects.toMatchObject(invalid)
  expect((await pool.query("SELECT 1 FROM rooms.accounts WHERE password_hash IS NULL")).rowCount).toBe(1)
}),120000)

test.each([true,false])('activation racing with maintenance, correction %s', correction=>journey(async({pool,admin,token,service})=>{
  await pool.query("UPDATE rooms.account_tokens SET issued_at=issued_at-interval '60 seconds', expires_at=expires_at-interval '60 seconds'")
  const target=await admin.prepare(address,correction)
  const result=await Promise.allSettled([service.activate(token,randomUUID()),admin.maintain(target,correction?'new@example.test':undefined)])
  expect(result.filter(r=>r.status==='fulfilled')).toHaveLength(1)
  await expect(service.check(token)).rejects.toMatchObject(invalid)
  const event=(await pool.query("SELECT object_id FROM rooms.audit_events WHERE action='ACTIVATION_TOKEN_VALIDATION'")).rows[0]
  expect(event.object_id).toBeTruthy()
  expect((await pool.query('SELECT version FROM rooms.accounts')).rows[0].version).toBe(2)
}),120000)
