import { Injectable, Controller, Get, Header, Headers, Inject, Res } from '@nestjs/common'
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { ServerResponse } from 'node:http'
import { securityKey } from '@infrastructure/config/security'
import { CsrfProof, Internal } from '@rooms/contracts'

const cookieName = '__Host-rooms-csrf'
const lifetime = 15 * 60 * 1000

function context(cookie='') {
  return cookie.split(';').map(part=>part.trim()).find(part=>part.startsWith(cookieName+'='))?.slice(cookieName.length+1)
}

@Injectable()
export class Csrf {
  private sign(id:string, time:string) {
    return createHmac('sha256',securityKey('CSRF_SIGNING_KEY')).update(id+'.'+time).digest('base64url')
  }

  issue(cookie?:string) {
    const previous = context(cookie)
    const id = previous && /^[\w-]{43}$/.test(previous) ? previous : randomBytes(32).toString('base64url')
    const time = String(Date.now())
    return {
      cookie:cookieName+'='+id+'; Path=/; Secure; HttpOnly; SameSite=Strict',
      proof:CsrfProof.parse({csrfToken:time+'.'+this.sign(id,time)}),
    }
  }

  valid(cookie?:string, proof?:string) {
    const id = context(cookie)
    if (!id || !/^[\w-]{43}$/.test(id) || !proof || !/^\d{13}\.[\w-]{43}$/.test(proof)) return false
    const [time,signature] = proof.split('.')
    const age = Date.now()-Number(time)
    return age>=0 && age<lifetime && timingSafeEqual(Buffer.from(signature),Buffer.from(this.sign(id,time)))
  }
}

@Controller('api/security')
export class CsrfController {
  constructor(@Inject(Csrf) private readonly csrf:Csrf) {}

  @Get('csrf')
  @Header('Cache-Control','no-store')
  get(@Headers('cookie') cookie:string|undefined,@Res({passthrough:true}) res:ServerResponse) {
    let result
    try {
      result = this.csrf.issue(cookie)
    } catch {
      res.statusCode = 500
      return Internal.parse({code:'INTERNAL_ERROR'})
    }
    res.setHeader('Set-Cookie', result.cookie)
    return result.proof
  }
}
