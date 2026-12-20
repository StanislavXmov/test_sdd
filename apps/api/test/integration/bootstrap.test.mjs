import { test,expect,vi } from 'vitest'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { withDatabase, installClock, independentPool } from '../fixtures/database.mjs'
import { createRequire } from 'node:module'
import { createCli } from '../../dist/cli.module.js'
import { BootstrapAdminService } from '../../dist/modules/accounts/index.js'
import { administer } from '../../dist/terminal.js'
import { randomUUID } from 'node:crypto'

test('invalid activation origins stop issuance before account or token changes', () => withDatabase(async ({ pool, runtime }) => {
  await migrate(drizzle(pool), { migrationsFolder: 'apps/api/drizzle' })
  const cli = await createCli(runtime)
  const service = cli.get(BootstrapAdminService)
  const address = 'operator@example.test'
  const invalidOrigins = [
    undefined, 'invalid', 'http://example.test', 'https://user@example.test',
    'https://example.test/path', 'https://example.test?test', 'https://example.test#test',
  ]
  try {
    for (const invalid of invalidOrigins) {
      vi.stubEnv('APP_ORIGIN', invalid)
      const answers = ['Alex', 'Test', address, 'yes']
      const output = []
      const status = await administer('create', {
        interactive: true, ask: async () => answers.shift(), write: line => output.push(line),
      }, service)
      expect(status).toBe(1)
      expect(output.some(line => line.includes('example.test'))).toBe(false)
    }
    expect((await pool.query('TABLE rooms.accounts')).rowCount).toBe(0)
    expect((await pool.query('TABLE rooms.admin_bootstrap')).rowCount).toBe(0)
    expect((await pool.query('TABLE rooms.account_tokens')).rowCount).toBe(0)

    vi.stubEnv('APP_ORIGIN', 'https://example.test:7443/')
    const created = await service.create('Alex', 'Test', address)
    expect(created.url.startsWith('https://example.test:7443/activate#token=')).toBe(true)
    await pool.query(`UPDATE rooms.account_tokens SET issued_at=issued_at-interval '2 minutes',
      expires_at=expires_at-interval '2 minutes'`)
    const target = await service.prepare(address, true)
    vi.stubEnv('APP_ORIGIN', 'http://example.test')
    await expect(service.maintain(target)).rejects.toThrow('Invalid APP_ORIGIN')
    await expect(service.maintain(target, 'changed@example.test')).rejects.toThrow('Invalid APP_ORIGIN')
    expect((await pool.query('SELECT email, version FROM rooms.accounts')).rows)
      .toEqual([{ email: address, version: target.version }])
    expect((await pool.query('SELECT revoked_at, used_at FROM rooms.account_tokens')).rows)
      .toEqual([{ revoked_at: null, used_at: null }])
  } finally {
    vi.unstubAllEnvs()
    await cli.close()
  }
}), 120000)

test('operator creates once and corrects or reissues under lock with conditional audit',()=>withDatabase(async({pool,runtime})=>{
  await migrate(drizzle(pool), {migrationsFolder:'apps/api/drizzle'})
  vi.stubEnv('APP_ORIGIN','https://127.0.0.1:5173')
  const cli = await createCli(runtime)
  const service = cli.get(BootstrapAdminService)
  const tasks = async (cmd,...answers)=>{
    const lines=[]
    const status = await administer(cmd,{interactive:true,ask:async()=>answers.shift(),write:s=>lines.push(s)},service)
    const links=lines.filter(line=>line.startsWith('https://'))
    expect(links.length).toBeLessThanOrEqual(1)
    return {status,lines,link:links[0]}
  }
  const {ActivationService}=createRequire(import.meta.url)('../../dist/modules/accounts/activation.service.js')
  const check=url=>cli.get(ActivationService).check(url.split('#token=')[1])
  const advance=await installClock(pool,runtime)
  const actions = async()=> (await pool.query("SELECT action FROM rooms.audit_events WHERE outcome='SUCCESS'")).rows.map(r=>r.action)
  const address='alex@example.test'
  const other='other@example.test'
  try {
    for(const args of [[' ','Test'],['Alex',' ']]) {
      expect((await tasks('create',...args,address,'y')).status).toBe(1)
    }
    expect((await pool.query('TABLE rooms.accounts')).rowCount).toBe(0)
    expect((await pool.query('TABLE rooms.account_tokens')).rowCount).toBe(0)
    const created=await tasks('create','Alex','Test',' ALEX@example.test ','y')
    expect(created.status).toBe(0)
    expect(Boolean(created.link?.includes('/activate#token='))).toBe(true)
    const snapshotState=async()=> (await pool.query(`SELECT a.*,t.id AS token_id,t.token_digest,
      t.issued_at,t.expires_at,t.used_at,t.revoked_at FROM rooms.accounts a
      JOIN rooms.account_tokens t ON t.account_id=a.id`)).rows
    const initial=await snapshotState()
    const attempts=async()=> (await pool.query(`SELECT action,object_id,operation_id FROM rooms.audit_events
      WHERE outcome='DENIED'`)).rows
    const refused=async(action,...args)=>{
      const before=await attempts()
      const result=await tasks(...args)
      expect(result.status).toBe(1)
      expect(result.link).toBeUndefined()
      const after=await attempts()
      expect(after).toHaveLength(before.length+1)
      const added=after.filter(row=>!before.some(old=>old.operation_id===row.operation_id))
      expect(added).toEqual([{action,object_id:null,operation_id:expect.any(String)}])
      expect(await actions()).toHaveLength(2)
      expect(await snapshotState()).toEqual(initial)
      return result
    }
    await refused('ADMIN_BOOTSTRAP_CREATED','create','Alex','Test',other,'y')
    const early=await refused('ACTIVATION_TOKEN_ISSUED','reissue',address,'y')
    expect(early.lines.at(-1)).toBe('Retry after 60 seconds.')
    for(const command of ['reissue','correct-email']) {
      expect((await tasks(command,other,'y')).status).toBe(1)
    }
    for (const unchanged of [address,' ALEX@example.test ']) {
      expect((await tasks('correct-email',address,unchanged,'y')).status).toBe(1)
    }
    expect(await snapshotState()).toEqual(initial)
    expect((await service.prepare(address,true)).version).toBe(1)
    expect(await actions()).toHaveLength(2)
    await advance(20)
    const corrected=await tasks('correct-email',address,other,'y')
    expect(corrected.status).toBe(0)
    expect(corrected.link).toBeUndefined()
    expect(corrected.lines.at(-1)).toContain('with the new email after 40 seconds.')
    await expect(check(created.link)).rejects.toMatchObject({code:'INVALID_ACTIVATION_TOKEN'})
    expect((await actions()).sort()).toEqual(['ACTIVATION_TOKEN_ISSUED','ACTIVATION_TOKEN_REVOKED',
      'ADMIN_BOOTSTRAP_CREATED','ADMIN_BOOTSTRAP_EMAIL_CORRECTED'])
    await advance(59)
    const prior=await snapshotState()
    expect((await tasks('reissue',other,'y')).lines.at(-1)).toBe('Retry after 1 seconds.')
    expect(await snapshotState()).toEqual(prior)
    await advance(60)
    const issued=await tasks('reissue',other,'y')
    expect(issued.status).toBe(0)
    expect(Boolean(issued.link && issued.link!==created.link)).toBe(true)
    await check(issued.link)
    await advance(120)
    const snapshot=await service.prepare(other,true)
    const replacement=await service.maintain(snapshot,address)
    await expect(check(issued.link)).rejects.toMatchObject({code:'INVALID_ACTIVATION_TOKEN'})
    await check(replacement.url)
    const ids=(await pool.query('SELECT id FROM rooms.account_tokens ORDER BY issued_at')).rows
    const events=async id=>(await pool.query(`SELECT action,object_id FROM rooms.audit_events
      WHERE operation_id=(SELECT operation_id FROM rooms.audit_events
        WHERE object_id=$1 AND action='ACTIVATION_TOKEN_ISSUED' AND outcome='SUCCESS')
      ORDER BY action`,[id])).rows
    expect(await events(ids[2].id)).toEqual([
      {action:'ACTIVATION_TOKEN_ISSUED',object_id:ids[2].id},
      {action:'ACTIVATION_TOKEN_REVOKED',object_id:ids[1].id},
      {action:'ADMIN_BOOTSTRAP_EMAIL_CORRECTED',object_id:snapshot.id},
    ])
    await expect(service.maintain(snapshot)).rejects.toThrow()
    expect((await actions())).toHaveLength(8)
    await advance(180)
    const live=await tasks('reissue',address,'y')
    await expect(check(replacement.url)).rejects.toMatchObject({code:'INVALID_ACTIVATION_TOKEN'})
    await check(live.link)
    const latest=async()=> (await pool.query('SELECT id FROM rooms.account_tokens ORDER BY issued_at DESC LIMIT 1')).rows[0].id
    const liveId=await latest()
    expect(await events(liveId)).toEqual([
      {action:'ACTIVATION_TOKEN_ISSUED',object_id:liveId},
      {action:'ACTIVATION_TOKEN_REVOKED',object_id:ids[2].id},
    ])
    await advance(86581)
    const renewed=await tasks('reissue',address,'y')
    await expect(check(live.link)).rejects.toMatchObject({code:'INVALID_ACTIVATION_TOKEN'})
    await check(renewed.link)
    const renewedId=await latest()
    expect(await events(renewedId)).toEqual([{action:'ACTIVATION_TOKEN_ISSUED',object_id:renewedId}])
    expect(await actions()).toHaveLength(11)
    const audit=JSON.stringify((await pool.query('TABLE rooms.audit_events')).rows)
    for(const text of [address,other,created.link,issued.link,'Alex']) expect(audit.includes(text)).toBe(false)
    expect((await pool.query('SELECT id FROM rooms.accounts')).rows).toEqual([{id:snapshot.id}])
    await pool.query(`INSERT INTO rooms.accounts(id,first_name,last_name,email,role,status)
      VALUES(gen_random_uuid(),'Bob','Test',$1,'ADMIN','PENDING_ACTIVATION')`,[other])
    const unchanged=await snapshotState()
    const conflict=await tasks('correct-email',address,' OTHER@example.test ','y')
    expect(conflict.status).toBe(1)
    expect(conflict.link).toBeUndefined()
    expect(await snapshotState()).toEqual(unchanged)
    expect(await actions()).toHaveLength(11)
    expect((await attempts()).some(r=>r.action==='ADMIN_BOOTSTRAP_EMAIL_CORRECTED' && r.object_id===snapshot.id)).toBe(true)
  } finally {await cli.close();vi.unstubAllEnvs()}
}),120000)

test('an unmarked administrator still blocks provisioning',()=>withDatabase(async({pool,runtime})=>{
  await migrate(drizzle(pool),{migrationsFolder:'apps/api/drizzle'})
  vi.stubEnv('APP_ORIGIN','https://127.0.0.1:5173')
  const cli=await createCli(runtime)
  try {
    const id=randomUUID()
    await pool.query(`INSERT INTO rooms.accounts(id,first_name,last_name,email,role,status)
      VALUES($1,'Bob','Test','bob@example.test','ADMIN','PENDING_ACTIVATION')`,[id])
    await expect(cli.get(BootstrapAdminService).create('Alex','Test','alex@example.test')).rejects.toThrow()
    expect((await pool.query('SELECT id FROM rooms.accounts')).rows).toEqual([{id}])
    expect((await pool.query('TABLE rooms.admin_bootstrap')).rowCount).toBe(0)
    expect((await pool.query('TABLE rooms.account_tokens')).rowCount).toBe(0)
    expect((await pool.query('SELECT outcome,object_id FROM rooms.audit_events')).rows)
      .toEqual([{outcome:'DENIED',object_id:null}])
  } finally {await cli.close();vi.unstubAllEnvs()}
}),120000)

test.each([true,false])('independent provisioning connections, same address %s',same=>withDatabase(async({pool,runtime})=>{
  await migrate(drizzle(pool),{migrationsFolder:'apps/api/drizzle'})
  vi.stubEnv('APP_ORIGIN','https://127.0.0.1:5173')
  const second = independentPool(runtime)
  const contexts=await Promise.all([createCli(runtime),createCli(second)])
  try {
    const addresses=Array.from({length:2},()=>randomUUID()+'@example.test')
    const results=await Promise.allSettled(contexts.map((ctx,i)=>ctx.get(BootstrapAdminService)
      .create('Alex','Test',same?addresses[0]:addresses.at(i))))
    expect(results.map(r=>r.status).sort()).toEqual(['fulfilled','rejected'])
    for(const sql of ['TABLE rooms.accounts','TABLE rooms.admin_bootstrap','TABLE rooms.account_tokens']) {
      expect((await pool.query(sql)).rowCount).toBe(1)
    }
    const audit=await pool.query("SELECT count(*)::int AS n,count(DISTINCT operation_id)::int AS groups FROM rooms.audit_events WHERE outcome='SUCCESS'")
    expect(audit.rows[0]).toEqual({n:2,groups:1})
    expect((await pool.query("SELECT 1 FROM rooms.audit_events WHERE outcome='DENIED'")).rowCount).toBe(1)
  } finally {await Promise.all(contexts.map(ctx=>ctx.close()));await second.end();vi.unstubAllEnvs()}
}),120000)
