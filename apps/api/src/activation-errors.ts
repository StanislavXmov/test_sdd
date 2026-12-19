import { BadRequestException, Catch, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common'
import type { ServerResponse } from 'node:http'

// The HTTP parser can reject malformed JSON before controller validation.
@Catch(BadRequestException)
export class RequestErrors implements ExceptionFilter {
  catch(_error:BadRequestException, host:ArgumentsHost) {
    const res=host.switchToHttp().getResponse<ServerResponse>()
    res.writeHead(400,{'Content-Type':'application/json','Cache-Control':'no-store'})
    res.end(JSON.stringify({code:'INVALID_REQUEST'}))
  }
}
