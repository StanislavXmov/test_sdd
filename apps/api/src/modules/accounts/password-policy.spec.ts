import {test,expect} from 'vitest'
import {verify} from '@node-rs/argon2'
import {dictionary} from '@zxcvbn-ts/language-common'
import {passwordHash,passwordIssue} from './password-policy'

test('Unicode code points and spaces at both bounds, local blocklist',()=>{
  const text = (length:number)=>' '+ '🐱'.repeat(length-2)+' '
  expect(passwordIssue(text(14))).toBe('PASSWORD_TOO_SHORT')
  expect(passwordIssue(text(15))).toBeUndefined()
  expect(passwordIssue(text(128))).toBeUndefined()
  expect(passwordIssue(text(129))).toBe('PASSWORD_TOO_LONG')
  const known=dictionary['passwords-common'].find(s=>s.length>=15 && s.length<=128)!
  expect(passwordIssue(known)).toBe('PASSWORD_BLOCKED')
})
test('independent salts and exact password input',async()=>{
  const value = ' 🐱'.repeat(10)
  const first = await passwordHash(value)
  expect(first.startsWith('$argon2id$')).toBe(true)
  expect(first===await passwordHash(value)).toBe(false)
  expect(await verify(first,value)).toBe(true)
  expect(await verify(first,value.trim())).toBe(false)
})
