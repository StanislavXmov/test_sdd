import { test, expect } from 'vitest'
import { randomBytes, randomUUID } from 'node:crypto'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { withDatabase } from '../fixtures/database.mjs'

test('fresh account storage enforces identity, activation state and runtime grants', () => withDatabase(async ({ pool, runtime }) => {
  const apply = () => migrate(drizzle(pool), { migrationsFolder: 'apps/api/drizzle' })
  await apply()
  const id = randomUUID()
  const insert = `INSERT INTO rooms.accounts(id,first_name,last_name,email,role,status)
    VALUES($1,'Alex','Test',$2,'ADMIN','PENDING_ACTIVATION')`
  const fails = (code, sql, args) => expect(runtime.query(sql, args)).rejects.toMatchObject({code})
  await runtime.query(insert,[id,'alex@example.test'])
  await fails('23505',insert,[randomUUID(),'alex@example.test'])
  await fails('23514',insert,[randomUUID(),'Alex@example.test'])
  for (const change of ["status='ACTIVE'", "status='OTHER'", "password_hash='bad'", "version=0"]) {
    await fails('23514','UPDATE rooms.accounts SET ' + change)
  }
  const marker = 'INSERT INTO rooms.admin_bootstrap(account_id) VALUES ($1)'
  await runtime.query(marker,[id])
  await fails('23505',marker,[id])
  await fails('23514','INSERT INTO rooms.admin_bootstrap(id,account_id) VALUES (2,$1)',[id])
  for (const statement of ['DELETE FROM', 'TRUNCATE', 'DROP TABLE']) {
    await fails('42501',statement+' rooms.admin_bootstrap')
  }
  await fails('42501','UPDATE rooms.admin_bootstrap SET id=1')
  const token = `INSERT INTO rooms.account_tokens(id,account_id,purpose,token_digest,issued_at,expires_at)
    VALUES(gen_random_uuid(),$1,'ACTIVATION',$2,now(),now()+interval '24 hours')`
  const digest = randomBytes(32)
  await fails('23514',token,[id,randomBytes(8)])
  await runtime.query(token,[id,digest])
  await fails('23505',token,[id,randomBytes(32)])
  await runtime.query('UPDATE rooms.account_tokens SET revoked_at=now()')
  await fails('23505',token,[id,digest])
  await runtime.query(token,[id,randomBytes(32)])
  await apply()
  expect((await runtime.query('SELECT account_id FROM rooms.admin_bootstrap')).rows).toEqual([{account_id:id}])
  expect((await runtime.query('TABLE rooms.account_tokens')).rowCount).toBe(2)
}),120000)

test('counter keys, scope and window capacity are enforced', () => withDatabase(async ({ pool, runtime }) => {
  await migrate(drizzle(pool), { migrationsFolder: 'apps/api/drizzle' })
  const add = (scope, n, size=32) => runtime.query(
    'INSERT INTO rooms.rate_limit_counters VALUES ($1,$2,array_fill(now(),ARRAY[$3::int]))',
    [scope,randomBytes(size),n])
  for (const [scope, limit] of [['validate',60], ['activate',20]]) {
    await add(scope,limit)
    await expect(add(scope,limit+1)).rejects.toMatchObject({code:'23514'})
  }
  await expect(add('other',1)).rejects.toMatchObject({code:'23514'})
  await expect(add('validate',1,5)).rejects.toMatchObject({code:'23514'})
  await expect(runtime.query('TRUNCATE rooms.rate_limit_counters')).rejects.toMatchObject({code:'42501'})
  expect((await runtime.query("UPDATE rooms.rate_limit_counters SET admitted='{}'")).rowCount).toBe(2)
  expect((await runtime.query('DELETE FROM rooms.rate_limit_counters')).rowCount).toBe(2)
}),120000)
