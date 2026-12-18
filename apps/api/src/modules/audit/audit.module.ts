import { Module, type DynamicModule } from '@nestjs/common'
import { Pool } from 'pg'
import type { Policies } from './audit.types'
import { AuditWriter } from './audit.writer'

@Module({})
export class AuditModule {
  static register(policies: Policies): DynamicModule {
    return {
      module: AuditModule,
      providers: [{
        provide: AuditWriter,
        inject: [Pool],
        useFactory: (pool: Pool) => new AuditWriter(pool, policies),
      }],
      exports: [AuditWriter],
    }
  }
}
