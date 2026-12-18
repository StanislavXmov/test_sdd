import { expect, test, vi } from 'vitest'
import { Pool } from 'pg'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { HealthModule } from '@modules/health'

test('one owned pool closes once and injected pools remain with their caller', async () => {
  vi.stubEnv('DATABASE_URL', 'postgres://rooms_runtime:synthetic@127.0.0.1:1/rooms')
  try {
    const owned = await NestFactory.createApplicationContext(AppModule.register(), { logger: false, abortOnError: false })
    expect(owned.get(HealthModule)).toBeInstanceOf(HealthModule)
    const close = vi.spyOn(owned.get(Pool), 'end')
    await owned.close()
    expect(close).toHaveBeenCalledOnce()

    const pool = new Pool()
    const external = await NestFactory.createApplicationContext(AppModule.register(pool), { logger: false, abortOnError: false })
    const end = vi.spyOn(pool, 'end')
    expect(external.get(Pool)).toBe(pool)
    await external.close()
    expect(end).not.toHaveBeenCalled()
    await pool.end()
  } finally {
    vi.unstubAllEnvs()
  }
})
