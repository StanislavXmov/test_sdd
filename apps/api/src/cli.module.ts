import 'reflect-metadata'
import { Module, type DynamicModule } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import type { Pool } from 'pg'
import { DatabaseModule } from '@infrastructure/database'
import { AccountsModule } from '@modules/accounts'

@Module({})
export class CliModule {
  static register(pool?: Pool): DynamicModule {
    return { module: CliModule, imports: [DatabaseModule.register(pool), AccountsModule.register()] }
  }
}

export function createCli(pool?: Pool) {
  return NestFactory.createApplicationContext(CliModule.register(pool), { logger:false, abortOnError:false })
}
