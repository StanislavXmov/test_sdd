import { SensitiveInput } from './audit.errors'

export function sensitive(value: string) {
  const text = value.normalize('NFKC').replace(/\s+/gu, ' ')
  return /(?:bearer +\S|(?:password|passwd|token|cookie|secret|пароль)["']? *[:=] *\S|https?:\/\/\S*(?:activat|reset|recover)|argon2(?:id|i|d)\$)/iu.test(text)
}

export function safeInput(value: unknown) {
  if (typeof value !== 'string') throw new Error('Invalid audit data')
  const text = value
  if (sensitive(text)) throw new SensitiveInput()
  return text
}
