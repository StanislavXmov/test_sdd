import { test, expect, vi, afterEach } from 'vitest'
import { HealthService } from './health.service'

afterEach(() => vi.useRealTimers())

test.each([500, 2200])('deadline includes %i ms acquisition', async delay => {
  vi.useFakeTimers()
  const release = vi.fn()
  const query = vi.fn(() => new Promise(() => {}))
  const connect = () => new Promise(resolve => setTimeout(() => resolve({ release, query }), delay))
  const done = vi.fn()
  const result = new HealthService({ connect: vi.fn().mockImplementation(connect) }).ready().then(done)
  await vi.advanceTimersByTimeAsync(1999)
  expect(done).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(done).toHaveBeenCalledWith(false)
  await vi.advanceTimersByTimeAsync(200)
  await result
  expect(release).toHaveBeenCalledExactlyOnceWith(true)
  expect(query).toHaveBeenCalledTimes(delay < 2000 ? 1 : 0)
})
