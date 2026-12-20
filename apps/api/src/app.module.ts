import 'reflect-metadata'
import { Module, type DynamicModule } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import type { Pool } from 'pg'
import { DatabaseModule } from '@infrastructure/database'
import { HealthModule } from '@modules/health'
import { AuditWriter, type Policies } from '@modules/audit'
import { AccountsModule } from '@modules/accounts'
import { RequestErrors } from './activation-errors'

@Module({})
export class AppModule {
  static register(pool?: Pool, policies: Policies = new Map()): DynamicModule {
    return {
      module: AppModule,
      imports: [DatabaseModule.register(pool), HealthModule, AccountsModule.register(policies,true)],
    }
  }
}

export async function createApi(pool?: Pool) {
  const app = await NestFactory.create(AppModule.register(pool), { logger: false, abortOnError: false })
  app.useGlobalFilters(new RequestErrors(app.get(AuditWriter)))
  return app
}
