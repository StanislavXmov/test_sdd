import {test, expect, vi} from 'vitest'
import {randomBytes,randomUUID} from 'node:crypto'
import {dictionary} from '@zxcvbn-ts/language-common'
import {drizzle} from 'drizzle-orm/node-postgres'
import {migrate} from 'drizzle-orm/node-postgres/migrator'
import request from 'supertest'
import {withDatabase} from '../fixtures/database.mjs'
import {createApi} from '../../dist/app.module.js'
import {createCli} from '../../dist/cli.module.js'
import {BootstrapAdminService} from '../../dist/modules/accounts/index.js'
import {createRequire} from 'node:module'

const contracts=createRequire(import.meta.url)('@rooms/contracts')
const origin='https://127.0.0.1:5173'
const validation='/api/accounts/activation/validate'
const redemption='/api/accounts/activate'
function contract(path,method,response) {
  const operation=Reflect.get(Reflect.get(contracts.document.paths,path),method)
  const spec=Reflect.get(operation.responses,String(response.status))
  expect(spec).toBeDefined()
  if(response.status===204) return expect(response.text).toBe('')
  const schema=spec.content['application/json'].schema.$ref.split('/').pop()
  expect(Reflect.get(contracts,schema).safeParse(response.body).success).toBe(true)
  if (response.status===429) contracts.RetryAfter.parse(response.headers['retry-after'])
}
async function setup(pool) {
  vi.stubEnv('APP_ORIGIN',origin)
  for(const name of ['CSRF_SIGNING_KEY','RATE_LIMIT_KEY']) vi.stubEnv(name,randomBytes(32).toString('hex'))
  await migrate(drizzle(pool), {migrationsFolder:'apps/api/drizzle'})
}

async function client(runtime) {
  const app=await createApi(runtime)
  try {
    await app.init()
    const http=request(app.getHttpServer())
    const csrf=await http.get('/api/security/csrf').expect(200).expect('Cache-Control','no-store')
    contract('/api/security/csrf','get',csrf)
    const proof=contracts.CsrfProof.parse(csrf.body)
    const cookie=csrf.headers['set-cookie'][0].split(';')[0]
    return {app,http,post:(path,body)=>http.post(path).set('Origin',origin).set('Cookie',cookie)
      .set('X-CSRF-Token',proof.csrfToken).send(body).expect(res=>{contract(path,'post',res)})}
  } catch (error) {
    await app.close()
    throw error
  }
}

test('D3 HTTP, CSRF, safe refusals and activation replay',()=>withDatabase(async({pool,runtime})=>{
  await setup(pool)
  const cli=await createCli(runtime)
  const {app,http,post}=await client(runtime)
  try {
    const link=await cli.get(BootstrapAdminService).create('Alex','Test','alex@example.test')
    const token=link.url.split('#token=')[1]
    const password=randomUUID()
    await http.post(redemption).set('Content-Type','application/json').send('{').expect(400,{code:'INVALID_REQUEST'})
    for (const path of [validation,redemption]) {
      const body=path===validation?{token}:{token,password}
      await http.post(path).send(body).expect(403,{code:'ORIGIN_REJECTED'})
      await http.post(path).set('Origin',origin).send(body).expect(403,{code:'CSRF_INVALID'})
      await post(path,{...body,extra:true}).expect(400,{code:'INVALID_REQUEST'})
    }
    const denials=await pool.query("SELECT * FROM rooms.audit_events WHERE reason_code IN ('ORIGIN_REJECTED','CSRF_INVALID')")
    expect(denials.rowCount).toBe(4)
    for(const row of denials.rows) expect(row).toMatchObject({actor_kind:'ANONYMOUS',outcome:'DENIED',object_id:null})
    await post(validation,{token}).expect(200,{valid:true}).expect('Cache-Control','no-store')
    await post(redemption,{token:'invalid',password:'x'}).expect(400,{code:'INVALID_ACTIVATION_TOKEN'})
    await post(redemption,{token,password:'x'}).expect(422,{code:'PASSWORD_TOO_SHORT'})
    await post(redemption,{token,password:'x'.repeat(129)}).expect(422,{code:'PASSWORD_TOO_LONG'})
    const blocked=dictionary['passwords-common'].find(s=>s.length>=15 && s.length<=128)
    await post(redemption,{token,password:blocked}).expect(422,{code:'PASSWORD_BLOCKED'})
    await pool.query("ALTER TABLE rooms.audit_events ADD CONSTRAINT refuse CHECK (action <> 'ACTIVATION_TOKEN_CONSUMED')")
    await post(redemption,{token,password}).expect(500,{code:'INTERNAL_ERROR'})
    await pool.query('ALTER TABLE rooms.audit_events DROP CONSTRAINT refuse')
    const ok=await post(redemption,{token,password}).expect(204)
    expect(ok.text).toBe('')
    expect(ok.headers['set-cookie']).toBeUndefined()
    await post(redemption,{token,password}).expect(400,{code:'INVALID_ACTIVATION_TOKEN'})
    await http.post('/api/admin/create').expect(404)
    const audit=JSON.stringify((await pool.query('TABLE rooms.audit_events')).rows)
    for (const value of [password,token,origin,'alex@example.test']) expect(audit.includes(value)).toBe(false)
    await pool.query('REVOKE INSERT ON rooms.audit_events FROM rooms_runtime')
    await http.post(validation).send({token}).expect(403,{code:'ORIGIN_REJECTED'})
    await http.post(redemption).set('Origin',origin).send({token,password}).expect(403,{code:'CSRF_INVALID'})
  } finally {await cli.close();await app.close();vi.unstubAllEnvs()}
}),120000)

test('shared scoped counters survive restart and reject without extending the wait',()=>withDatabase(async({pool,runtime})=>{
  await setup(pool)
  const first=await client(runtime)
  let firstClosed=false
  let second
  const body={token:'invalid',password:randomUUID()}
  try {
    second=await client(runtime)
    const start=performance.now()
    const attempts=await Promise.all(Array.from({length:21},(_,i)=>
      (i%2?first:second).post(redemption,body).set('X-Forwarded-For','192.0.2.'+i)))
    expect(attempts.filter(r=>r.status===400)).toHaveLength(20)
    const denied=attempts.find(r=>r.status===429)
    expect(denied.body).toEqual({code:'RATE_LIMIT_EXCEEDED'})
    contracts.RetryAfter.parse(denied.headers['retry-after'])
    expect((await pool.query('TABLE rooms.audit_events')).rowCount).toBe(21)
    console.info('Synthetic burst: 21 requests, 21 audit writes, elapsed ms',Math.round(performance.now()-start))
    await first.app.close()
    firstClosed=true
    await second.post(validation,{token:body.token}).expect(400)
    await pool.query("UPDATE rooms.rate_limit_counters SET admitted=array_fill(clock_timestamp(),ARRAY[60]) WHERE scope='validate'")
    await second.post(validation,{token:body.token}).expect(429)
    await pool.query("UPDATE rooms.rate_limit_counters SET admitted=ARRAY[clock_timestamp()-interval '61 seconds'] WHERE scope='validate'")
    const restarted=await client(runtime)
    try {
      await restarted.post(redemption,body).expect(429)
      expect((await pool.query("SELECT 1 FROM rooms.rate_limit_counters WHERE scope='validate'")).rowCount).toBe(0)
    } finally {await restarted.app.close()}
    await pool.query('REVOKE INSERT ON rooms.audit_events FROM rooms_runtime')
    await second.post(redemption,body).expect(429)
    expect((await pool.query("SELECT cardinality(admitted) AS n FROM rooms.rate_limit_counters WHERE scope='activate'")).rows[0].n).toBe(20)
    await pool.query("UPDATE rooms.rate_limit_counters SET admitted[1]=clock_timestamp()-interval '60 seconds' WHERE scope='activate'")
    await second.post(redemption,body).expect(400)
    await pool.query('REVOKE SELECT ON rooms.rate_limit_counters FROM rooms_runtime')
    await second.post(validation,{token:body.token}).expect(503,{code:'SERVICE_UNAVAILABLE'})
  } finally {
    vi.unstubAllEnvs()
    await Promise.all([firstClosed ? undefined : first.app.close(), second?.app.close()])
  }
}),120000)

test('startup cleanup uses earliest termination, preserves live rows and audit, CLI has no cleanup',()=>withDatabase(async({pool,runtime})=>{
  await setup(pool)
  const create=await createCli(runtime)
  await create.get(BootstrapAdminService).create('Alex','Test','test@example.test')
  await create.close()
  await pool.query(`UPDATE rooms.account_tokens SET issued_at=now()-interval '48 hours',
    expires_at=now()-interval '24 hours', revoked_at=now()`)
  await pool.query(`INSERT INTO rooms.account_tokens
    SELECT gen_random_uuid(),account_id,purpose,decode(repeat(hex,32),'hex'), now()-age,
      now()-age+interval '24 hours', used, revoked FROM rooms.account_tokens CROSS JOIN
      (VALUES ('01',interval '25 hours',now()-interval '24 hours',NULL::timestamptz),
        ('02',interval '25 hours',NULL,now()-interval '24 hours'),
        ('03',interval '1 minute',NULL,NULL),
        ('04',interval '24 hours',NULL,now()-interval '23 hours')) f(hex,age,used,revoked)`)
  const cli=await createCli(runtime)
  await cli.close()
  expect((await pool.query('TABLE rooms.account_tokens')).rowCount).toBe(5)
  const api=await client(runtime)
  try {
    expect((await pool.query('TABLE rooms.account_tokens')).rowCount).toBe(2)
    expect((await pool.query('TABLE rooms.audit_events')).rowCount).toBe(2)
  } finally {await api.app.close();vi.unstubAllEnvs()}
}),120000)
