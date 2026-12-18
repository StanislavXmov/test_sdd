import { expect, test, vi } from 'vitest'
import { AuditWriter, auditLossCount } from './audit.writer'
import { actor, job, policies } from '../../../test/fixtures/audit'

test('timeout preserves failure and releases a late checkout without writing', async () => {
  vi.useFakeTimers()
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    const late = {release: vi.fn(), query: vi.fn()}
    const original = new Error('private-marker')
    const connect = vi.fn().mockRejectedValueOnce(original)
      .mockImplementationOnce(() => new Promise(resolve => setTimeout(() => resolve(late), 2100)))
    const count = auditLossCount()
    const result = expect(new AuditWriter({connect}, policies).run(actor, job, [], vi.fn())).rejects.toBe(original)
    await vi.advanceTimersByTimeAsync(2000)
    await result
    expect(auditLossCount()).toBe(count + 1)
    expect(log.mock.calls).toEqual([['Audit attempt could not be recorded']])
    await vi.advanceTimersByTimeAsync(100)
    expect(late.release).toHaveBeenCalledOnce()
    expect(late.query).not.toHaveBeenCalled()
  } finally {
    log.mockRestore()
    vi.useRealTimers()
  }
})

test('lost commit response never appends a contradictory failure', async () => {
  const query = vi.fn(async sql => {
    if (sql === 'COMMIT') throw new Error('lost connection')
  })
  const release = vi.fn()
  const connect = vi.fn().mockResolvedValue({query, release})
  await expect(new AuditWriter({connect}, policies).run(actor, job, [], vi.fn())).rejects.toThrow('lost connection')
  expect(release).toHaveBeenCalledWith(true)
  expect(connect).toHaveBeenCalledOnce()
})
