import { Controller, Get, Header, Inject, ServiceUnavailableException } from '@nestjs/common'
import { Live, Ready, Unavailable } from '@rooms/contracts'
import { HealthService } from './health.service'

@Controller('api/health')
export class HealthController {
  constructor(@Inject(HealthService) private readonly health: HealthService) {}

  @Get('live')
  @Header('Cache-Control', 'no-store')
  live() {
    return Live.parse({ status: 'ok' })
  }

  @Get('ready')
  @Header('Cache-Control', 'no-store')
  async ready() {
    if (!await this.health.ready()) {
      throw new ServiceUnavailableException(Unavailable.parse({ status: 'unavailable' }))
    }
    return Ready.parse({ status: 'ready' })
  }
}
