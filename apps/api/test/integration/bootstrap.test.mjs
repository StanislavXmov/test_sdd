import { test,expect,vi } from 'vitest'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { withDatabase } from '../fixtures/database.mjs'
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
  const age = seconds=>pool.query(`UPDATE rooms.account_tokens SET issued_at=issued_at-$1*interval '1 second',
    expires_at=expires_at-$1*interval '1 second'`,[seconds])
  const actions = async()=> (await pool.query("SELECT action FROM rooms.audit_events WHERE outcome='SUCCESS'")).rows.map(r=>r.action)
  const address='alex@example.test'
  const other='other@example.test'
  try {
    const created=await tasks('create','Alex','Test',' ALEX@example.test ','y')
    expect(created.status).toBe(0)
    expect(Boolean(created.link?.includes('/activate#token='))).toBe(true)
    expect((await tasks('create','Alex','Test',other,'y')).status).toBe(1)
    expect((await tasks('reissue',other,'y')).status).toBe(1)
    expect((await tasks('reissue',address,'y')).status).toBe(1)
    for (const unchanged of [address,' ALEX@example.test ']) {
      expect((await tasks('correct-email',address,unchanged,'y')).status).toBe(1)
    }
    expect((await service.prepare(address,true)).version).toBe(1)
    expect(await actions()).toHaveLength(2)
    await age(20)
    const corrected=await tasks('correct-email',address,other,'y')
    expect(corrected.status).toBe(0)
    expect(corrected.link).toBeUndefined()
    expect((await actions()).sort()).toEqual(['ACTIVATION_TOKEN_ISSUED','ACTIVATION_TOKEN_REVOKED',
      'ADMIN_BOOTSTRAP_CREATED','ADMIN_BOOTSTRAP_EMAIL_CORRECTED'])
    await age(39)
    expect((await tasks('reissue',other,'y')).status).toBe(1)
    await age(1)
    const issued=await tasks('reissue',other,'y')
    expect(issued.status).toBe(0)
    expect(Boolean(issued.link && issued.link!==created.link)).toBe(true)
    await age(60)
    const snapshot=await service.prepare(other,true)
    await service.maintain(snapshot,address)
    await expect(service.maintain(snapshot)).rejects.toThrow()
    expect((await actions())).toHaveLength(8)
    await age(86401)
    expect((await tasks('reissue',address,'y')).status).toBe(0)
    expect(await actions()).toHaveLength(9)
    const audit=JSON.stringify((await pool.query('TABLE rooms.audit_events')).rows)
    for(const text of [address,other,created.link,issued.link,'Alex']) expect(audit.includes(text)).toBe(false)
    expect((await pool.query('SELECT id FROM rooms.accounts')).rows).toEqual([{id:snapshot.id}])
  } finally {await cli.close();vi.unstubAllEnvs()}
}),120000)

test.each([true,false])('independent provisioning connections, same address %s',same=>withDatabase(async({pool,runtime})=>{
  await migrate(drizzle(pool),{migrationsFolder:'apps/api/drizzle'})
  vi.stubEnv('APP_ORIGIN','https://127.0.0.1:5173')
  const second = new runtime.constructor({...runtime.options,password:runtime.options.password})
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
