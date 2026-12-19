import { dictionary } from '@zxcvbn-ts/language-common'
import { hash, Algorithm } from '@node-rs/argon2'
import { randomBytes } from 'node:crypto'

const blocked = new Set(dictionary['passwords-common'].map(value => value.toLowerCase()))

export function passwordIssue(password:string) {
  const size = Array.from(password).length
  if (size < 15) return 'PASSWORD_TOO_SHORT'
  if (size > 128) return 'PASSWORD_TOO_LONG'
  if (blocked.has(password.toLowerCase())) return 'PASSWORD_BLOCKED'
}

export function passwordHash(password:string) {
  return hash(password, {algorithm:Algorithm.Argon2id, memoryCost:19*1024,
    timeCost:2,parallelism:1,salt:randomBytes(16)})
}
