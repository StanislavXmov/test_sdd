import {test, expect, vi} from 'vitest'
import {randomUUID} from 'node:crypto'
import {verify} from '@node-rs/argon2'
import {drizzle} from 'drizzle-orm/node-postgres'
import {migrate} from 'drizzle-orm/node-postgres/migrator'
import {withDatabase,independentPool,installClock} from '../fixtures/database.mjs'
import {administer} from '../../dist/terminal.js'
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
      const peer=independentPool(runtime)
      try {
        const second=await createCli(peer)
        try {
          await check({admin,token,pool,runtime,service:cli.get(ActivationService),
            other:second.get(ActivationService),operator:second.get(BootstrapAdminService)})
        } finally {await second.close()}
      } finally {await peer.end()}
    } finally {await cli.close();vi.unstubAllEnvs()}
  })
}

// Hold the row until PostgreSQL confirms each independent waiter is queued.
async function contend(pool,operations,beforeRelease=async()=>{}) {
  const gate=await pool.connect()
  const pending=[]
  try {
    await gate.query('BEGIN')
    await gate.query('SELECT id FROM rooms.accounts FOR UPDATE')
    for(const run of operations) {
      pending.push(Promise.allSettled([run()]))
      await vi.waitFor(async()=>{
        const blocked=await pool.query(`SELECT pid FROM pg_stat_activity
          WHERE usename='rooms_runtime' AND wait_event_type='Lock'
          AND query LIKE '%rooms.accounts%' AND query LIKE '%FOR UPDATE%'`)
        expect(blocked.rowCount).toBe(pending.length)
      },{timeout:10000,interval:20})
    }
    await beforeRelease(gate)
    await gate.query('COMMIT')
  } finally {
    gate.release(true)
    await Promise.all(pending)
  }
  return (await Promise.all(pending)).flat()
}

test('repeated validation, rejected password, atomic audit rollback, one winner and replay',()=>journey(async({pool,token,admin,service,other})=>{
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
  const attempts=await contend(pool,[()=>service.activate(token,passwords[0]),()=>other.activate(token,passwords[1])])
  expect(attempts[1]).toMatchObject({status:'rejected',reason:invalid})
  expect(attempts.filter(r=>r.status==='fulfilled')).toHaveLength(1)
  const row=(await pool.query('SELECT * FROM rooms.accounts')).rows[0]
  expect(row.status).toBe('ACTIVE')
  expect(row.version).toBe(2)
  expect(await verify(row.password_hash,passwords.at(attempts.findIndex(r=>r.status==='fulfilled')))).toBe(true)
  expect((await pool.query("SELECT 1 FROM rooms.audit_events WHERE actor_kind='ANONYMOUS' AND outcome='SUCCESS'")).rowCount).toBe(2)
  await expect(service.activate(token,randomUUID())).rejects.toMatchObject(invalid)
  for(const correction of [true,false]) await expect(admin.prepare(address,correction)).rejects.toThrow()
  expect((await pool.query('SELECT used_at FROM rooms.account_tokens')).rows).toEqual([{used_at:row.activated_at}])
  expect((await pool.query("SELECT 1 FROM rooms.audit_events WHERE action='ACTIVATION_TOKEN_VALIDATION' AND object_id IS NULL")).rowCount).toBe(1)
}),120000)

test('two confirmed commands expose only the committed replacement',()=>journey(async({pool,admin,operator,service})=>{
  await pool.query("UPDATE rooms.account_tokens SET issued_at=issued_at-interval '60 seconds', expires_at=expires_at-interval '60 seconds'")
  const outputs=[[],[]]
  const command=(instance,lines)=>{
    const answers=[address,'yes']
    return administer('reissue',{interactive:true,ask:async()=>answers.shift(),write:s=>lines.push(s)},instance)
  }
  const results=await contend(pool,[()=>command(admin,outputs[0]),()=>command(operator,outputs[1])])
  expect(results.map(r=>r.value)).toEqual([0,1])
  const links=outputs.map(lines=>lines.filter(s=>s.startsWith('https://')))
  expect(links.map(list=>list.length)).toEqual([1,0])
  await service.check(links[0][0].split('#token=')[1])
  expect((await pool.query('SELECT version FROM rooms.accounts')).rows).toEqual([{version:2}])
  expect((await pool.query('TABLE rooms.account_tokens')).rowCount).toBe(2)
}),120000)

test('expiry cutoff and independent account salts',()=>journey(async({pool,runtime,token,service})=>{
  const advance=await installClock(pool,runtime)
  await pool.query(`UPDATE rooms.account_tokens SET issued_at='2030-01-01 00:00:00+00',
    expires_at='2030-01-02 00:00:00+00'`)
  await advance(86399.999999)
  await service.check(token)
  await advance(86400)
  await expect(service.check(token)).rejects.toMatchObject(invalid)
  await expect(service.activate(token,randomUUID())).rejects.toMatchObject(invalid)
  await advance(86399)
  const {issue}=createRequire(import.meta.url)('../../dist/modules/accounts/activation-token.js')
  const link=issue()
  const id=randomUUID()
  await pool.query(`INSERT INTO rooms.accounts(id,first_name,last_name,email,role,status)
    VALUES($1,'Bob','Test','bob@example.test','ADMIN','PENDING_ACTIVATION')`,[id])
  await pool.query(`INSERT INTO rooms.account_tokens(id,account_id,purpose,token_digest,issued_at,expires_at)
    VALUES($1,$2,'ACTIVATION',$3,'2030-01-01 00:00:00+00','2030-01-02 00:00:00+00')`,[link.id,id,link.digest])
  const password=randomUUID()
  await service.activate(token,password)
  await service.activate(link.url.split('#token=')[1],password)
  const hashes=(await pool.query('SELECT password_hash FROM rooms.accounts')).rows.map(r=>r.password_hash)
  expect(new Set(hashes.map(hash=>hash.split('$')[4])).size).toBe(2)
  for(const hash of hashes) expect(await verify(hash,password)).toBe(true)
}),120000)

test('expiry between preliminary check and transaction leaves password unset',()=>journey(async({pool,token,service})=>{
  await service.check(token)
  const [attempt]=await contend(pool,[()=>service.activate(token,randomUUID())],gate=>
    gate.query("UPDATE rooms.account_tokens SET issued_at=now()-interval '24 hours',expires_at=now()"))
  expect(attempt).toMatchObject({status:'rejected',reason:invalid})
  expect((await pool.query('SELECT activated_at,used_at FROM rooms.accounts CROSS JOIN rooms.account_tokens')).rows)
    .toEqual([{activated_at:null,used_at:null}])
  await expect(service.check(token)).rejects.toMatchObject(invalid)
  await expect(service.activate(token,randomUUID())).rejects.toMatchObject(invalid)
  expect((await pool.query("SELECT 1 FROM rooms.accounts WHERE password_hash IS NULL")).rowCount).toBe(1)
}),120000)

test.each([[true,true],[true,false],[false,true],[false,false]])(
  'activation racing with maintenance, correction %s, activation first %s',
  (correction,first)=>journey(async({pool,operator,token,service})=>{
  await pool.query("UPDATE rooms.account_tokens SET issued_at=issued_at-interval '60 seconds', expires_at=expires_at-interval '60 seconds'")
  const target=await operator.prepare(address,correction)
  const password=randomUUID()
  const activate=()=>service.activate(token,password)
  const maintain=()=>operator.maintain(target,correction?'new@example.test':undefined)
  const result=await contend(pool,first?[activate,maintain]:[maintain,activate])
  expect(result[0].status).toBe('fulfilled')
  expect(result[1].reason.code).toBe(first?'NOT_PENDING':'INVALID_ACTIVATION_TOKEN')
  const row=(await pool.query('TABLE rooms.accounts')).rows[0]
  expect(row.email).toBe(!first && correction?'new@example.test':address)
  if(first) {
    expect(await verify(row.password_hash,password)).toBe(true)
    expect((await pool.query('TABLE rooms.account_tokens')).rowCount).toBe(1)
  } else {
    expect(row.password_hash).toBeNull()
    await service.check(result[0].value.url.split('#token=')[1])
  }
  expect(result.filter(r=>r.status==='fulfilled')).toHaveLength(1)
  await expect(service.check(token)).rejects.toMatchObject(invalid)
  const event=(await pool.query("SELECT object_id FROM rooms.audit_events WHERE action='ACTIVATION_TOKEN_VALIDATION'")).rows[0]
  expect(event.object_id).toBeTruthy()
  expect((await pool.query('SELECT version FROM rooms.accounts')).rows[0].version).toBe(2)
}),120000)
