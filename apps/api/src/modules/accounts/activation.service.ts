import { Inject, Injectable } from '@nestjs/common'
import { AuditWriter, Denied } from '@modules/audit'
import { AccountsRepository } from './accounts.repository'
import { digest } from './activation-token'
import { passwordIssue, passwordHash } from './password-policy'

const actor = {kind:'ANONYMOUS'} as const

@Injectable()
export class ActivationService {
  constructor(@Inject(AccountsRepository) private readonly repo:AccountsRepository,
    @Inject(AuditWriter) private readonly audit:AuditWriter) {}

  async check(token:string) {
    await this.eligible(token)
  }

  private async eligible(token:string, password?:string) {
    const validation = password === undefined
    const action = validation ? 'ACTIVATION_TOKEN_VALIDATION' : 'ACCOUNT_ACTIVATED'
    let objectId:string | undefined
    try {
      const bytes = digest(token)
      const row = bytes && await this.repo.lookup(bytes)
      if (row) objectId = validation ? row.id : row.account_id
      if (!row?.valid) throw new Denied('INVALID_ACTIVATION_TOKEN')
      if (typeof password === 'undefined') return {...row, hash:''}
      const issue = passwordIssue(password)
      if (issue) throw new Denied(issue)
      return {...row, hash:await passwordHash(password)}
    } catch (error) {
      await this.audit.recordAttempt(actor,{action,objectId},error instanceof Denied?'DENIED':'FAILURE')
      throw error
    }
  }

  async activate(token:string,password:string) {
    const row = await this.eligible(token,password)
    const primary = {action:'ACCOUNT_ACTIVATED',objectId:row.account_id,
      before:{status:'PENDING_ACTIVATION'},after:{status:'ACTIVE'}}
    return this.audit.run(actor,primary,[{action:'ACTIVATION_TOKEN_CONSUMED',objectId:row.id}],
      tx=>this.repo.activate(tx,row,row.hash))
  }
}
