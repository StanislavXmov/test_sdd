import { Inject, Module, type DynamicModule, type OnApplicationShutdown } from '@nestjs/common'
import { Pool } from 'pg'
import { createPool } from './database.provider'

const OWNED = Symbol('owned pool')

@Module({})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(Pool) private readonly pool: Pool, @Inject(OWNED) private readonly owned: boolean) {}

  static register(pool?: Pool): DynamicModule {
    return {
      module: DatabaseModule,
      global: true,
      providers: [
        pool ? { provide: Pool, useValue: pool } : { provide: Pool, useFactory: createPool },
        { provide: OWNED, useValue: !pool },
      ],
      exports: [Pool],
    }
  }

  async onApplicationShutdown() {
    if (this.owned) await this.pool.end()
  }
}
