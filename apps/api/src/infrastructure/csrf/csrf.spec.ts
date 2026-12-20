import { test,expect,vi } from 'vitest'
import { randomBytes } from 'node:crypto'
import { Csrf } from './index'

test('cookie binding, refresh and exact 15 minute CSRF expiry',()=>{
  vi.stubEnv('CSRF_SIGNING_KEY', randomBytes(32).toString('hex'))
  vi.useFakeTimers()
  try {
    const service=new Csrf()
    const {proof,cookie}=service.issue()
    expect(cookie).toContain('Path=/; Secure; HttpOnly; SameSite=Strict')
    expect(service.valid(service.issue().cookie, proof.csrfToken)).toBe(false)
    expect(service.valid(cookie,proof.csrfToken+'x')).toBe(false)
    vi.advanceTimersByTime(899999)
    expect(service.valid(cookie,proof.csrfToken)).toBe(true)
    vi.advanceTimersByTime(1)
    expect(service.valid(cookie,proof.csrfToken)).toBe(false)
    const refreshed=service.issue(cookie)
    expect(refreshed.cookie===cookie).toBe(true)
    expect(service.valid(cookie,refreshed.proof.csrfToken)).toBe(true)
  } finally {vi.useRealTimers();vi.unstubAllEnvs()}
})
