import { Injectable, Inject, type OnApplicationBootstrap } from '@nestjs/common'
import { Interval } from '@nestjs/schedule'
import { RateLimit } from '@infrastructure/rate-limit'
import { AccountsRepository } from './accounts.repository'

@Injectable()
export class TokenCleanup implements OnApplicationBootstrap {
  private running = false
  constructor(@Inject(AccountsRepository) private readonly accounts:AccountsRepository,
    @Inject(RateLimit) private readonly limits:RateLimit) {}

  onApplicationBootstrap() { return this.run() }

  @Interval(15 * 60 * 1000)
  async run() {
    if (this.running) return
    this.running = true
    try {
      await this.accounts.cleanup()
      await this.limits.cleanup()
    } catch {
      console.error('Scheduled account cleanup unavailable')
    } finally { this.running=false }
  }
}
