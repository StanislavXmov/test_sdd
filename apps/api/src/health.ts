import 'reflect-metadata'
import { Controller, Get, Header, Inject, Module, ServiceUnavailableException } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import type { Pool, PoolClient } from 'pg'
import { Live, Ready, Unavailable } from '@rooms/contracts'

export async function probe(pool: Pick<Pool, 'connect'>): Promise<boolean> {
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

@Controller('api/health')
class HealthController {
  constructor(@Inject('database') private readonly pool: Pool) {}

  @Get('live')
  @Header('Cache-Control', 'no-store')
  live() {
    return Live.parse({ status: 'ok' })
  }

  @Get('ready')
  @Header('Cache-Control', 'no-store')
  async ready() {
    if (!await probe(this.pool)) {
      throw new ServiceUnavailableException(Unavailable.parse({ status: 'unavailable' }))
    }
    return Ready.parse({ status: 'ready' })
  }
}

export function createApi(pool: Pool) {
  @Module({
    controllers: [HealthController],
    providers: [{ provide: 'database', useValue: pool }],
  })
  class AppModule {}
  return NestFactory.create(AppModule, { logger: false, abortOnError: false })
}
