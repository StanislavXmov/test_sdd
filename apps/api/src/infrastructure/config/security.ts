import { z } from 'zod'

export function securityKey(name: 'CSRF_SIGNING_KEY'|'RATE_LIMIT_KEY') {
  const value = name==='CSRF_SIGNING_KEY' ? process.env.CSRF_SIGNING_KEY : process.env.RATE_LIMIT_KEY
  const result = z.string().regex(/^[a-f0-9]{64}$/i).safeParse(value)
  if (!result.success || process.env.CSRF_SIGNING_KEY?.toLowerCase()===process.env.RATE_LIMIT_KEY?.toLowerCase()) {
    throw new Error('Invalid server key configuration')
  }
  return Buffer.from(result.data,'hex')
}
