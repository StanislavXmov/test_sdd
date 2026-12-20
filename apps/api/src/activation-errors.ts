import { BadRequestException, Catch, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { AuditWriter } from '@modules/audit'

// The HTTP parser can reject malformed JSON before controller validation.
@Catch(BadRequestException)
export class RequestErrors implements ExceptionFilter {
  constructor(private readonly audit:AuditWriter) {}

  async catch(_error:BadRequestException, host:ArgumentsHost) {
    const req=host.switchToHttp().getRequest<IncomingMessage>()
    const path=req.url?.split('?')[0].replace(/\/$/,'').toLowerCase()
    if (req.method==='POST' && (path==='/api/accounts/activation/validate' || path==='/api/accounts/activate')) {
      const action=path==='/api/accounts/activate'?'ACCOUNT_ACTIVATED':'ACTIVATION_TOKEN_VALIDATION'
      await this.audit.recordAttempt({kind:'ANONYMOUS'},{action},'DENIED')
    }
    const res=host.switchToHttp().getResponse<ServerResponse>()
    res.writeHead(400,{'Content-Type':'application/json','Cache-Control':'no-store'})
    res.end(JSON.stringify({code:'INVALID_REQUEST'}))
  }
}
