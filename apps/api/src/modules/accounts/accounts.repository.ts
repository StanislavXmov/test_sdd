import { Inject, Injectable } from '@nestjs/common'
import { Pool, type PoolClient } from 'pg'
import { Denied } from '@modules/audit'

export type Tx = Pick<PoolClient,'query'>
export type Target = {id:string, version:number, email:string}
type Link = {id:string, digest:Buffer}
type Candidate = {id:string,account_id:string,version:number,valid:boolean}

function changed(count: number | null) {
  if (count !== 1) throw new Denied('STALE')
}

@Injectable()
export class AccountsRepository {
  constructor(@Inject(Pool) private readonly pool: Pool) {}

  async cleanup() {
    await this.pool.query(`DELETE FROM rooms.account_tokens
      WHERE least(used_at,revoked_at,expires_at) <= statement_timestamp()-interval '24 hours'`)
  }

  async lookup(bytes:Buffer) {
    const result = await this.pool.query<Candidate>(`SELECT x.id,x.account_id,a.version,
      (x.purpose='ACTIVATION' AND x.used_at IS NULL AND x.revoked_at IS NULL
      AND x.expires_at>clock_timestamp() AND a.status='PENDING_ACTIVATION') AS valid
      FROM rooms.account_tokens x JOIN rooms.accounts a ON a.id=x.account_id
      WHERE x.token_digest=$1`,[bytes])
    return result.rows[0]
  }

  async activate(tx:Tx,row:Candidate,hash:string) {
    const invalid = () => new Denied('INVALID_ACTIVATION_TOKEN')
    const account = await tx.query(`SELECT id FROM rooms.accounts WHERE id=$1
      AND version=$2 AND status='PENDING_ACTIVATION' FOR UPDATE`,[row.account_id,row.version])
    if (!account.rowCount) throw invalid()
    await tx.query('SELECT id FROM rooms.account_tokens WHERE id=$1 FOR UPDATE',[row.id])
    const token = await tx.query(`WITH instant AS MATERIALIZED (SELECT clock_timestamp() AS t)
      UPDATE rooms.account_tokens SET used_at=t FROM instant
      WHERE id=$1 AND account_id=$2 AND purpose='ACTIVATION' AND used_at IS NULL
        AND revoked_at IS NULL AND expires_at>t RETURNING used_at::text AS at`,[row.id,row.account_id])
    if (!token.rowCount) throw invalid()
    changed((await tx.query(`UPDATE rooms.accounts SET password_hash=$1,
      activated_at=$2,status='ACTIVE',version=version+1 WHERE id=$3`,
      [hash,token.rows[0].at,row.account_id])).rowCount)
  }

  async pending(email: string, tx: Tx = this.pool, expected?: Target) {
    const result = await tx.query<Target>(`SELECT a.id,a.version,a.email FROM rooms.accounts a
      JOIN rooms.admin_bootstrap b ON b.account_id=a.id
      WHERE email=$1 AND role='ADMIN' AND status='PENDING_ACTIVATION'` +
      (expected ? ' FOR UPDATE OF a' : ''),[email])
    const row = result.rows[0]
    if (!row || (expected && (expected.id !== row.id || expected.version !== row.version))) {
      throw new Denied('NOT_PENDING')
    }
    return row
  }

  async create(tx: Tx, id: string, first: string, last: string, address: string) {
    const result = await tx.query(`INSERT INTO rooms.accounts(id,first_name,last_name,email,role,status)
      SELECT $1,$2,$3,$4,'ADMIN','PENDING_ACTIVATION'
      WHERE NOT EXISTS (SELECT FROM rooms.accounts WHERE role='ADMIN') ON CONFLICT DO NOTHING`,
    [id,first,last,address])
    changed(result.rowCount)
    changed((await tx.query('INSERT INTO rooms.admin_bootstrap(account_id) VALUES ($1) ON CONFLICT DO NOTHING',[id])).rowCount)
  }

  async state(tx: Tx, id: string) {
    // The account row is locked before querying its last issuance, even if revoked.
    const last = await tx.query('SELECT id FROM rooms.account_tokens WHERE account_id=$1 ORDER BY issued_at DESC LIMIT 1 FOR UPDATE',[id])
    const {rows} = await tx.query<{at:string,wait:number,live:boolean,open:boolean}>(`
      WITH instant AS MATERIALIZED (SELECT clock_timestamp() AS t)
      SELECT t::text AS at, greatest(0,ceil(extract(epoch FROM issued_at + interval '60 seconds' - t)))::int AS wait,
        revoked_at IS NULL AND used_at IS NULL AND expires_at>t AS live,
        x.id IS NOT NULL AND revoked_at IS NULL AND used_at IS NULL AS open
      FROM instant LEFT JOIN rooms.account_tokens x ON x.id=$1`,[last.rows[0]?.id])
    return {...rows[0],id:last.rows[0]?.id as string | undefined}
  }

  async maintain(tx: Tx, account: Target, address: string, old: string | undefined, at: string) {
    changed((await tx.query(`UPDATE rooms.accounts SET email=$1, version=version+1
      WHERE id=$2 AND version=$3`,[address,account.id,account.version])).rowCount)
    if (old) changed((await tx.query('UPDATE rooms.account_tokens SET revoked_at=$1 WHERE id=$2 AND revoked_at IS NULL AND used_at IS NULL',[at,old])).rowCount)
  }

  async insertLink(tx: Tx, id: string, link: Link, at?: string) {
    const result = await tx.query<{expires_at:Date}>(`WITH instant AS MATERIALIZED (
      SELECT coalesce($4::timestamptz,clock_timestamp()) AS t)
      INSERT INTO rooms.account_tokens(id,account_id,purpose,token_digest,issued_at,expires_at)
      SELECT $1,$2,'ACTIVATION',$3,t,t+interval '24 hours' FROM instant RETURNING expires_at`,
    [link.id,id,link.digest,at])
    return {expires:result.rows[0].expires_at}
  }
}
