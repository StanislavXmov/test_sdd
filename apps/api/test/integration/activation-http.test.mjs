import {test, expect, vi} from 'vitest'
import {randomBytes,randomUUID} from 'node:crypto'
import {dictionary} from '@zxcvbn-ts/language-common'
import {drizzle} from 'drizzle-orm/node-postgres'
import {migrate} from 'drizzle-orm/node-postgres/migrator'
import request from 'supertest'
import {withDatabase,independentPool,installClock} from '../fixtures/database.mjs'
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
    const originalKey=process.env.CSRF_SIGNING_KEY
    vi.stubEnv('CSRF_SIGNING_KEY','private-synthetic-marker')
    const failure=await http.get('/api/security/csrf').expect(500,{code:'INTERNAL_ERROR'})
      .expect('Cache-Control','no-store')
    contract('/api/security/csrf','get',failure)
    expect(failure.headers['set-cookie']).toBeUndefined()
    vi.stubEnv('CSRF_SIGNING_KEY',originalKey)
    const link=await cli.get(BootstrapAdminService).create('Alex','Test','alex@example.test')
    const token=link.url.split('#token=')[1]
    const password=randomUUID()
    const expiry=async()=> (await pool.query('SELECT expires_at::text FROM rooms.account_tokens')).rows
    const initial=await expiry()
    const old=vi.spyOn(Date,'now').mockReturnValue(Date.now()-900001)
    let expired
    try { expired=await http.get('/api/security/csrf').expect(200) } finally {old.mockRestore()}
    const cookie=expired.headers['set-cookie'][0].split(';')[0]
    const renewed=await http.get('/api/security/csrf').set('Cookie',cookie).expect(200)
    const foreign=await http.get('/api/security/csrf').expect(200)
    expect(await expiry()).toEqual(initial)
    const auditRows=async()=> (await pool.query('SELECT * FROM rooms.audit_events')).rows
    for (const path of [validation,redemption]) {
      const body=path===validation?{token}:{token,password}
      const action=path===validation?'ACTIVATION_TOKEN_VALIDATION':'ACCOUNT_ACTIVATED'
      const refused=async(req,code)=>{
        const before=await auditRows()
        await req.expect(code==='INVALID_REQUEST'?400:403,{code})
        const after=await auditRows()
        const added=after.filter(row=>!before.some(previous=>previous.event_id===row.event_id))
        expect(added).toHaveLength(1)
        expect(added[0]).toMatchObject({action,actor_kind:'ANONYMOUS',outcome:'DENIED',object_id:null,
          reason_code:code==='INVALID_REQUEST'?null:code})
      }
      await refused(http.post(path).set('Content-Type','application/json').send('{'),'INVALID_REQUEST')
      await refused(post(path,{...body,extra:true}),'INVALID_REQUEST')
      await refused(http.post(path).send(body),'ORIGIN_REJECTED')
      await refused(http.post(path).set('Origin','https://foreign.example.test').send(body),'ORIGIN_REJECTED')
      await refused(http.post(path).set('Origin',origin).send(body),'CSRF_INVALID')
      for(const proof of [expired.body.csrfToken,foreign.body.csrfToken,renewed.body.csrfToken+'x']) {
        await refused(http.post(path).set('Origin',origin).set('Cookie',cookie)
          .set('X-CSRF-Token',proof).send(body),'CSRF_INVALID')
      }
      for(const bad of ['invalid',randomBytes(32).toString('base64url')]) {
        await post(path,{...body,token:bad}).expect(400,{code:'INVALID_ACTIVATION_TOKEN'})
      }
    }
    for(const state of ['expired','revoked']) {
      if(state==='expired') {
        await pool.query("UPDATE rooms.account_tokens SET issued_at=now()-interval '24 hours',expires_at=now()")
      } else {
        await pool.query("UPDATE rooms.account_tokens SET issued_at=now(),expires_at=now()+interval '24 hours',revoked_at=now()")
      }
      await post(validation,{token}).expect(400,{code:'INVALID_ACTIVATION_TOKEN'})
      await post(redemption,{token,password}).expect(400,{code:'INVALID_ACTIVATION_TOKEN'})
    }
    await pool.query('UPDATE rooms.account_tokens SET revoked_at=NULL')
    await pool.query('REVOKE SELECT ON rooms.account_tokens FROM rooms_runtime')
    await post(validation,{token}).expect(500,{code:'INTERNAL_ERROR'})
    await pool.query('GRANT SELECT ON rooms.account_tokens TO rooms_runtime')
    expect((await auditRows()).filter(r=>r.outcome==='FAILURE')).toMatchObject([
      {action:'ACTIVATION_TOKEN_VALIDATION',object_id:null,actor_kind:'ANONYMOUS'}])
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
    await post(validation,{token}).expect(400,{code:'INVALID_ACTIVATION_TOKEN'})
    for(const command of ['create','correct-email','reissue']) await http.post('/api/admin/'+command).expect(404)
    const audit=JSON.stringify((await pool.query('TABLE rooms.audit_events')).rows)
    for (const value of [password,token,origin,'alex@example.test']) expect(audit.includes(value)).toBe(false)
    await pool.query('REVOKE INSERT ON rooms.audit_events FROM rooms_runtime')
    for(const path of [validation,redemption]) {
      const body=path===validation?{token}:{token,password}
      await http.post(path).send(body).expect(403,{code:'ORIGIN_REJECTED'})
      await http.post(path).set('Origin',origin).send(body).expect(403,{code:'CSRF_INVALID'})
    }
  } finally {await cli.close();await app.close();vi.unstubAllEnvs()}
}),120000)

test('shared scoped counters survive restart and reject without extending the wait',()=>withDatabase(async({pool,runtime})=>{
  await setup(pool)
  const peer=independentPool(runtime)
  const advance=await installClock(pool,runtime,peer)
  const first=await client(runtime)
  let firstClosed=false
  let second
  const load=createRequire(import.meta.url)
  const {AccountsRepository}=load('../../dist/modules/accounts/accounts.repository.js')
  const policy=load('../../dist/modules/accounts/password-policy.js')
  const {issue}=load('../../dist/modules/accounts/activation-token.js')
  const lookup=vi.spyOn(AccountsRepository.prototype,'lookup')
  const hash=vi.spyOn(policy,'passwordHash')
  try {
    second=await client(peer)
    const inputs=[]
    for(let i=0;i<21;i++) {
      const link=issue()
      const id=randomUUID()
      await pool.query(`INSERT INTO rooms.accounts(id,first_name,last_name,email,role,status)
        VALUES($1,'Alex','Test',$2,'ADMIN','PENDING_ACTIVATION')`,[id,id+'@example.test'])
      await pool.query(`INSERT INTO rooms.account_tokens(id,account_id,purpose,token_digest,issued_at,expires_at)
        VALUES($1,$2,'ACTIVATION',$3,'2030-01-01 00:00:00+00','2030-01-02 00:00:00+00')`,[link.id,id,link.digest])
      inputs.push({token:link.url.split('#token=')[1],password:randomUUID()})
    }
    const attempts=await Promise.all(inputs.map((data,i)=>
      (i%2?first:second).post(redemption,data).set('X-Forwarded-For','192.0.2.'+i)))
    expect(attempts.filter(r=>r.status===204)).toHaveLength(20)
    const index=attempts.findIndex(r=>r.status===429)
    const body=inputs.at(index)
    expect(attempts.at(index).body).toEqual({code:'RATE_LIMIT_EXCEEDED'})
    expect(attempts.at(index).headers['retry-after']).toBe('60')
    expect(lookup).toHaveBeenCalledTimes(20)
    expect(hash).toHaveBeenCalledTimes(20)
    await first.app.close()
    firstClosed=true
    await second.post(validation,{token:body.token}).expect(200)
    await pool.query(`UPDATE rooms.rate_limit_counters SET admitted=array_fill(admitted[1],ARRAY[60])
      WHERE scope='validate'`)
    await second.post(validation,{token:body.token}).expect(429)
    const denied=await pool.query(`SELECT action,actor_kind,outcome,object_id FROM rooms.audit_events
      WHERE reason_code='RATE_LIMIT_EXCEEDED' ORDER BY action`)
    expect(denied.rows).toEqual(['ACCOUNT_ACTIVATED','ACTIVATION_TOKEN_VALIDATION'].map(action=>
      ({action,actor_kind:'ANONYMOUS',outcome:'DENIED',object_id:null})))
    const ipv6=await createApi(runtime)
    try {
      await ipv6.listen(0,'::1')
      const http=request(await ipv6.getUrl())
      const csrf=await http.get('/api/security/csrf').expect(200)
      await http.post(validation).set('Origin',origin).set('Cookie',csrf.headers['set-cookie'][0].split(';')[0])
        .set('X-CSRF-Token',csrf.body.csrfToken).send({token:body.token}).expect(200)
    } finally {await ipv6.close()}
    await pool.query(`UPDATE rooms.rate_limit_counters SET admitted[1]=admitted[1]-interval '1 second'
      WHERE scope='activate'`)
    const counters=async()=> (await pool.query("SELECT admitted::text FROM rooms.rate_limit_counters WHERE scope='activate'")).rows
    const full=await counters()
    await advance(58.999999)
    const restarted=await client(runtime)
    lookup.mockClear()
    hash.mockClear()
    try {
      await restarted.post(redemption,body).expect(429).expect('Retry-After','1')
      await pool.query('REVOKE INSERT ON rooms.audit_events FROM rooms_runtime')
      await second.post(redemption,body).expect(429)
      await second.post(validation,{token:body.token}).expect(429)
      await pool.query('GRANT INSERT ON rooms.audit_events TO rooms_runtime')
      expect(lookup).not.toHaveBeenCalled()
      expect(hash).not.toHaveBeenCalled()
      expect(await counters()).toEqual(full)
      expect((await pool.query(`SELECT 1 FROM rooms.accounts a JOIN rooms.account_tokens t ON t.account_id=a.id
        WHERE a.status='PENDING_ACTIVATION' AND a.version=1 AND a.password_hash IS NULL
          AND t.used_at IS NULL AND t.revoked_at IS NULL`)).rowCount).toBe(1)
      await advance(59)
      await restarted.post(redemption,body).expect(204)
      await second.post(redemption,body).expect(429)
      await advance(60)
      const {RateLimit}=load('../../dist/infrastructure/rate-limit/index.js')
      await restarted.app.get(RateLimit).cleanup()
      expect((await pool.query("SELECT 1 FROM rooms.rate_limit_counters WHERE scope='validate'")).rowCount).toBe(0)
    } finally {await restarted.app.close()}
    await pool.query('REVOKE SELECT ON rooms.rate_limit_counters FROM rooms_runtime')
    await second.post(validation,{token:body.token}).expect(503,{code:'SERVICE_UNAVAILABLE'})
  } finally {
    lookup.mockRestore()
    hash.mockRestore()
    vi.unstubAllEnvs()
    await Promise.all([firstClosed ? undefined : first.app.close(), second?.app.close()])
    await peer.end()
  }
}),120000)

test('admission recovers when cleanup removes the conflicting key before locking',()=>withDatabase(async({pool,runtime})=>{
  await setup(pool)
  const {RateLimit}=createRequire(import.meta.url)('../../dist/infrastructure/rate-limit/index.js')
  const peer=independentPool(runtime)
  const cleanup=new RateLimit(peer)
  const ip='192.0.2.1'
  try {
    const advance=await installClock(pool,runtime,peer)
    await new RateLimit(runtime).admit('validate',ip,60)
    await advance(60)
    let removed=false
    const interleaved=new RateLimit({
      async connect() {
        const db=await runtime.connect()
        return {
          release:discard=>db.release(discard),
          async query(sql,args) {
            const result=await db.query(sql,args)
            if(sql.startsWith('INSERT') && result.rowCount===0 && !removed) {
              await cleanup.cleanup()
              removed=(await peer.query('TABLE rooms.rate_limit_counters')).rowCount===0
            }
            return result
          },
        }
      },
    })
    expect(await interleaved.admit('validate',ip,60)).toBe(0)
    expect(removed).toBe(true)
    expect((await pool.query('SELECT cardinality(admitted) AS n FROM rooms.rate_limit_counters')).rows)
      .toEqual([{n:1}])
  } finally {await peer.end();vi.unstubAllEnvs()}
}),120000)

test('startup cleanup uses earliest termination, preserves live rows and audit, CLI has no cleanup',()=>withDatabase(async({pool,runtime})=>{
  await setup(pool)
  const create=await createCli(runtime)
  await create.get(BootstrapAdminService).create('Alex','Test','test@example.test')
  await create.close()
  const peer=independentPool(runtime)
  const apps=[]
  try {
    const advance=await installClock(pool,runtime,peer)
    await pool.query(`UPDATE rooms.account_tokens SET issued_at='2029-12-31 00:00:00+00',
      expires_at='2030-01-01 00:00:00+00', revoked_at='2030-01-01 01:00:00+00'`)
    await pool.query(`INSERT INTO rooms.account_tokens
      SELECT gen_random_uuid(),account_id,purpose,decode(repeat(hex,32),'hex'), t-age,
        t-age+interval '24 hours', t-used, t-revoked FROM rooms.account_tokens
        CROSS JOIN (SELECT timestamptz '2030-01-02 00:00:00+00' AS t) instant
        CROSS JOIN (VALUES
          ('01',interval '25 hours',interval '24 hours',NULL::interval),
          ('02',interval '25 hours',NULL,interval '24 hours'),
          ('03',interval '1 minute',NULL,NULL),
          ('04',interval '24 hours',NULL,interval '23 hours')) f(hex,age,used,revoked)`)
    const ids=async()=> (await pool.query('SELECT id FROM rooms.account_tokens ORDER BY id')).rows
    const before=await ids()
    expect(before).toHaveLength(5)
    const survivors=await pool.query(`SELECT id FROM rooms.account_tokens
      WHERE get_byte(token_digest,0) IN (3,4) AND issued_at >= '2030-01-01 00:00:00+00' ORDER BY id`)
    expect(survivors.rowCount).toBe(2)
    await advance(86399.999999)
    apps.push(await client(runtime))
    expect(await ids()).toEqual(before)
    await advance(86400)
    const cli=await createCli(runtime)
    await cli.close()
    expect(await ids()).toEqual(before)
    const {TokenCleanup}=createRequire(import.meta.url)('../../dist/modules/accounts/token-cleanup.js')
    await Promise.all([apps[0].app.get(TokenCleanup).run(),client(peer).then(api=>apps.push(api))])
    expect(await ids()).toEqual(survivors.rows)
    expect((await pool.query('TABLE rooms.audit_events')).rowCount).toBe(2)
  } finally {
    await Promise.all(apps.map(api=>api.app.close()))
    await peer.end()
    vi.unstubAllEnvs()
  }
}),120000)
