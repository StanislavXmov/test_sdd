import { Injectable, Inject } from '@nestjs/common'
import { Pool } from 'pg'
import { createHmac } from 'node:crypto'
import { securityKey } from '@infrastructure/config/security'

@Injectable()
export class RateLimit {
  constructor(@Inject(Pool) private readonly pool:Pool) {}

  async admit(scope:'validate'|'activate', ip:string, limit:number) {
    const key = createHmac('sha256',securityKey('RATE_LIMIT_KEY'))
      .update(scope+'|'+ip.replace(/^::ffff:/i,'')).digest()
    const client = await this.pool.connect()
    let discard = false
    try {
      await client.query('BEGIN')
      // Cleanup can delete a stale conflicting row before SELECT acquires its lock.
      // An inserted row is already protected by this transaction.
      for (;;) {
        const inserted = await client.query(`INSERT INTO rooms.rate_limit_counters(scope,key_digest)
          VALUES($1,$2) ON CONFLICT DO NOTHING`,[scope,key])
        if (inserted.rowCount) break
        const locked = await client.query(`SELECT scope FROM rooms.rate_limit_counters
          WHERE scope=$1 AND key_digest=$2 FOR UPDATE`,[scope,key])
        if (locked.rowCount) break
      }
      const result = await client.query<{wait:number}>(`
        WITH instant AS MATERIALIZED (SELECT clock_timestamp() AS t),
        recent AS MATERIALIZED (
          SELECT t, ARRAY(SELECT stamp FROM unnest(admitted) AS stamp
            WHERE stamp > t - interval '60 seconds' ORDER BY stamp) AS stamps
          FROM rooms.rate_limit_counters, instant WHERE scope=$1 AND key_digest=$2
        )
        UPDATE rooms.rate_limit_counters SET admitted =
          CASE WHEN cardinality(stamps) < $3 THEN array_append(stamps,t) ELSE stamps END
        FROM recent WHERE scope=$1 AND key_digest=$2
        RETURNING CASE WHEN cardinality(stamps) < $3 THEN 0
          ELSE ceil(extract(epoch FROM stamps[1]+interval '60 seconds'-t))::int END AS wait`,[scope,key,limit])
      const wait = result.rows[0].wait
      await client.query('COMMIT')
      return wait
    } catch (error) {
      try { await client.query('ROLLBACK') } catch {discard=true}
      throw error
    } finally {client.release(discard)}
  }

  async cleanup() {
    await this.pool.query(`DELETE FROM rooms.rate_limit_counters
      WHERE admitted[cardinality(admitted)] <= clock_timestamp()-interval '60 seconds'`)
  }
}
