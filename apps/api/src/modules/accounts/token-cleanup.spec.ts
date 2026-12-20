import {test,vi,expect} from 'vitest'
import { TokenCleanup } from './token-cleanup'
import type { AccountsRepository } from './accounts.repository'
import type { RateLimit } from '@infrastructure/rate-limit'

test('cleanup isolates failure, skips overlapping passes and retries',async()=>{
  const cleanup=vi.fn().mockRejectedValueOnce(new Error('private')).mockResolvedValue(undefined)
  const rates=vi.fn()
  const scheduler=new TokenCleanup({cleanup} as unknown as AccountsRepository,{cleanup:rates} as unknown as RateLimit)
  const log=vi.spyOn(console,'error').mockImplementation(()=>{})
  try {
    await Promise.all([scheduler.onApplicationBootstrap(),scheduler.run()])
    expect(log.mock.calls).toEqual([['Scheduled account cleanup unavailable']])
    expect(cleanup).toHaveBeenCalledOnce()
    await scheduler.run()
    expect(rates).toHaveBeenCalledOnce()
  } finally {log.mockRestore()}
})
