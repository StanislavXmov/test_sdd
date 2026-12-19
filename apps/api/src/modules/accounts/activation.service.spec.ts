import {test, expect, vi} from 'vitest'
import type {AuditWriter} from '@modules/audit'
import type {AccountsRepository} from './accounts.repository'
import {ActivationService} from './activation.service'
import * as policy from './password-policy'

test('invalid link takes precedence over password policy and hashing',async()=>{
  const check=vi.spyOn(policy,'passwordIssue')
  const hash=vi.spyOn(policy,'passwordHash')
  const audit={recordAttempt:vi.fn()}
  try {
    const service=new ActivationService({lookup:vi.fn()} as unknown as AccountsRepository,audit as unknown as AuditWriter)
    await expect(service.activate('A'.repeat(43),'short')).rejects.toMatchObject({code:'INVALID_ACTIVATION_TOKEN'})
    expect(check).not.toHaveBeenCalled()
    expect(hash).not.toHaveBeenCalled()
    expect(audit.recordAttempt).toHaveBeenCalledOnce()
  } finally {vi.restoreAllMocks()}
})
