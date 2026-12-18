import 'reflect-metadata'
import { Module, type DynamicModule } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import type { Pool } from 'pg'
import { DatabaseModule } from '@infrastructure/database'
import { HealthModule } from '@modules/health'
import { AuditModule, type Policies } from '@modules/audit'

@Module({})
export class AppModule {
  static register(pool?: Pool, policies: Policies = new Map()): DynamicModule {
    return {
      module: AppModule,
      imports: [DatabaseModule.register(pool), HealthModule, AuditModule.register(policies)],
    }
  }
}

export function createApi(pool?: Pool) {
  return NestFactory.create(AppModule.register(pool), { logger: false, abortOnError: false })
}
