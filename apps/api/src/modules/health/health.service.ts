import { Inject, Injectable } from '@nestjs/common'
import { Pool, type PoolClient } from 'pg'

@Injectable()
export class HealthService {
  constructor(@Inject(Pool) private readonly pool: Pick<Pool, 'connect'>) {}

  ready() {
    return probe(this.pool)
  }
}

async function probe(pool: Pick<Pool, 'connect'>): Promise<boolean> {
  let client: PoolClient | undefined
  let expired = false
  let timer: NodeJS.Timeout
  const deadline = new Promise<false>(resolve => {
    timer = setTimeout(() => {
      expired = true
      resolve(false)
    }, 2000)
  })
  async function check() {
    const connection = await pool.connect()
    if (expired) {
      connection.release(true)
      return false
    }
    client = connection
    await connection.query('SELECT 1')
    return true
  }
  let healthy = false
  try {
    healthy = await Promise.race([check(), deadline])
    return healthy
  } catch {
    return false
  } finally {
    clearTimeout(timer!)
    client?.release(!healthy)
  }
}
