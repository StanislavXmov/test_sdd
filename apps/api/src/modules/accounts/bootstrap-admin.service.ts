import { Inject, Injectable } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { DatabaseError } from 'pg'
import { AuditWriter, Denied, type Change } from '@modules/audit'
import { AccountsRepository, type Target } from './accounts.repository'
import { email, issue, origin } from './activation-token'

const cli = {kind:'CLI'} as const
const issued = (objectId:string) => ({action:'ACTIVATION_TOKEN_ISSUED',objectId,createsObject:true})

@Injectable()
export class BootstrapAdminService {
  constructor(@Inject(AccountsRepository) private readonly repo: AccountsRepository,
    @Inject(AuditWriter) private readonly audit: AuditWriter) {}

  async create(first:string,last:string,address:string) {
    const link = issue()
    const id = randomUUID()
    const primary = {action:'ADMIN_BOOTSTRAP_CREATED',objectId:id,createsObject:true,after:{status:'PENDING_ACTIVATION',role:'ADMIN'}}
    return this.audit.run(cli,primary,[issued(link.id)],async tx=>{
      if (!first.trim() || !last.trim()) throw new Denied('INVALID_NAME')
      await this.repo.create(tx,id,first.trim(),last.trim(),email(address))
      return {url:link.url,...await this.repo.insertLink(tx,id,link)}
    })
  }

  async prepare(address:string, correction:boolean) {
    origin()
    try {
      return await this.repo.pending(email(address))
    } catch (error) {
      const action = correction ? 'ADMIN_BOOTSTRAP_EMAIL_CORRECTED' : 'ACTIVATION_TOKEN_ISSUED'
      await this.audit.recordAttempt(cli,{action},error instanceof Denied ? 'DENIED':'FAILURE')
      throw error
    }
  }

  async maintain(account:Target,replacement?:string) {
    const correction = replacement !== undefined
    const link = issue()
    const primary = correction ? {action:'ADMIN_BOOTSTRAP_EMAIL_CORRECTED',objectId:account.id} : issued(link.id)
    let plan: Awaited<ReturnType<AccountsRepository['state']>>
    let address: string
    return this.audit.run(cli,primary,async tx=>{
      address = correction ? email(replacement) : account.email
      if (correction && address === account.email) throw new Denied('UNCHANGED_EMAIL')
      await this.repo.pending(account.email,tx,account)
      plan = await this.repo.state(tx,account.id)
      if (!correction && plan.wait) throw new Denied('WAIT_'+plan.wait)
      const events: Change[] = []
      if (plan.live) events.push({action:'ACTIVATION_TOKEN_REVOKED',objectId:plan.id})
      if (correction && !plan.wait) events.push(issued(link.id))
      return events
    },async tx=>{
      try {
        await this.repo.maintain(tx,account,address,plan.open ? plan.id : undefined,plan.at)
      } catch (error) {
        if (error instanceof DatabaseError && error.code==='23505') throw new Denied('INVALID_EMAIL')
        throw error
      }
      if (plan.wait) return {wait:plan.wait}
      return {url:link.url,...await this.repo.insertLink(tx,account.id,link,plan.at)}
    })
  }
}
