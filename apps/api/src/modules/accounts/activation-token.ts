import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { z } from 'zod'
import { Denied } from '@modules/audit'

export function origin(value = process.env.APP_ORIGIN) {
  if (!value || !/^https:\/\/[^/?#@\\\s]+\/?$/.test(value)) throw new Error('Invalid APP_ORIGIN')
  const url = URL.parse(value)
  if (!url || url.origin === 'null') throw new Error('Invalid APP_ORIGIN')
  return url.origin
}

export function email(input: string) {
  const result = z.email().safeParse(input.trim().toLowerCase())
  if (!result.success) throw new Denied('INVALID_EMAIL')
  return result.data
}

export function digest(value: string) {
  if (!/^[\w-]{43}$/.test(value)) return null
  const bytes = Buffer.from(value,'base64url')
  if (bytes.toString('base64url') !== value) return null
  return createHash('sha256').update(bytes).digest()
}

export function issue() {
  const base = origin()
  const token = randomBytes(32).toString('base64url')
  return { id:randomUUID(), digest:digest(token)!, url:base+'/activate#token='+token }
}
