import { Module, type DynamicModule } from '@nestjs/common'
import { AuditModule, type Policies, type Policy } from '@modules/audit'
import { z } from 'zod'
import { AccountsRepository } from './accounts.repository'
import { BootstrapAdminService } from './bootstrap-admin.service'
import { ActivationService } from './activation.service'
import { ScheduleModule } from '@nestjs/schedule'
import { Csrf, CsrfController } from '@infrastructure/csrf'
import { RateLimit } from '@infrastructure/rate-limit'
import { ActivationController } from './activation.controller'
import { TokenCleanup } from './token-cleanup'

const reasons = ['RATE_LIMIT_EXCEEDED', 'CSRF_INVALID', 'ORIGIN_REJECTED']
const account = {objectType:'account', fields:z.object({
  role:z.literal('ADMIN').optional(), status:z.enum(['PENDING_ACTIVATION','ACTIVE']).optional(),
})}
const token = {objectType:'activation_token', fields:z.object({})}
const actions: Policies = new Map<string,Policy>([
  ['ADMIN_BOOTSTRAP_CREATED',account],
  ['ADMIN_BOOTSTRAP_EMAIL_CORRECTED',account],
  ['ACTIVATION_TOKEN_ISSUED',token],
  ['ACTIVATION_TOKEN_REVOKED',token],
  ['ACTIVATION_TOKEN_CONSUMED',token],
  ['ACTIVATION_TOKEN_VALIDATION',{...token,reasons}],
  ['ACCOUNT_ACTIVATED',{...account,reasons}],
])

@Module({})
export class AccountsModule {
  static register(extra: Policies = new Map(), http=false): DynamicModule {
    return {
      module: AccountsModule,
      controllers: http ? [CsrfController,ActivationController] : [],
      providers: [AccountsRepository, BootstrapAdminService, ActivationService,
        ...(http ? [Csrf,RateLimit,TokenCleanup] : [])],
      exports: [BootstrapAdminService],
      imports: [AuditModule.register(new Map([...extra,...actions])), ...(http?[ScheduleModule.forRoot()]:[])],
    }
  }
}
