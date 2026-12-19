import { Body, Controller, Header, HttpCode, Inject, Post, Req, Res } from '@nestjs/common'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { CheckLink, SetPassword, ValidLink, type ActivationCode } from '@rooms/contracts'
import { AuditWriter, Denied } from '@modules/audit'
import { Csrf } from '@infrastructure/csrf'
import { RateLimit } from '@infrastructure/rate-limit'
import { ActivationService } from './activation.service'
import { origin } from './activation-token'

@Controller('api/accounts')
export class ActivationController {
  constructor(@Inject(ActivationService) private readonly activation:ActivationService,
    @Inject(AuditWriter) private readonly audit:AuditWriter,
    @Inject(Csrf) private readonly csrf:Csrf,
    @Inject(RateLimit) private readonly limits:RateLimit) {}

  @Post('activation/validate')
  @HttpCode(200)
  @Header('Cache-Control','no-store')
  check(@Req() req:IncomingMessage,@Res({passthrough:true}) res:ServerResponse,@Body() body:unknown) {
    return this.handle('validate',req,res,body)
  }

  @Post('activate')
  @HttpCode(204)
  @Header('Cache-Control','no-store')
  activate(@Req() req:IncomingMessage,@Res({passthrough:true}) res:ServerResponse,@Body() body:unknown) {
    return this.handle('activate',req,res,body)
  }

  private async handle(scope:'validate'|'activate', req:IncomingMessage,res:ServerResponse,body:unknown) {
    const validate = scope==='validate'
    const action = validate?'ACTIVATION_TOKEN_VALIDATION':'ACCOUNT_ACTIVATED'
    const fail = (status:number,code:ActivationCode) => {
      res.statusCode=status
      return {code}
    }
    const reject = async (status:number,code:ActivationCode) => {
      await this.audit.recordAttempt({kind:'ANONYMOUS'},{action},status>=500?'FAILURE':'DENIED',code)
      return fail(status,code)
    }
    const parsed = (validate?CheckLink:SetPassword).safeParse(body)
    if (!parsed.success || req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json') {
      return reject(400,'INVALID_REQUEST')
    }
    if(req.headers.origin!==origin()) return reject(403,'ORIGIN_REJECTED')
    const proof=req.headers['x-csrf-token']
    if(typeof proof!=='string' || !this.csrf.valid(req.headers.cookie,proof)) return reject(403,'CSRF_INVALID')
    try {
      // Only trust the transport peer. Local Vite forwards from loopback.
      const wait=await this.limits.admit(scope,req.socket.remoteAddress ?? 'unknown',validate?60:20)
      if(wait) {
        res.setHeader('Retry-After',wait)
        return reject(429,'RATE_LIMIT_EXCEEDED')
      }
    } catch {return reject(503,'SERVICE_UNAVAILABLE')}
    try {
      if ('password' in parsed.data && typeof parsed.data.password === 'string') {
        await this.activation.activate(parsed.data.token,parsed.data.password)
        return
      }
      await this.activation.check(parsed.data.token)
      return ValidLink.parse({valid:true})
    } catch(error) {
      // The service has already accounted for the outcome.
      if (error instanceof Denied) {
        const code = error.code
        if(code==='PASSWORD_BLOCKED' || code==='PASSWORD_TOO_LONG' || code==='PASSWORD_TOO_SHORT') return fail(422,code)
        return fail(400,'INVALID_ACTIVATION_TOKEN')
      }
      return fail(500,'INTERNAL_ERROR')
    }
  }
}
