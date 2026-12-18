import { randomUUID } from 'node:crypto'
import { z } from 'zod'

const actorSchema = z.union([
  z.strictObject({ kind: z.literal('USER'), userId: z.uuid(), role: z.enum(['ADMIN', 'EMPLOYEE']) }),
  z.strictObject({ kind: z.enum(['SYSTEM', 'CLI', 'ANONYMOUS']) }),
])
const targetSchema = z.object({ action: z.string(), objectId: z.uuid().optional() })
const scalar = z.union([z.string(), z.number(), z.boolean(), z.null()])
type Snapshot = Record<string, z.infer<typeof scalar>>
export type Actor = z.infer<typeof actorSchema>
export type Target = z.infer<typeof targetSchema>
export type Change = Target & {
  before?: unknown
  after?: unknown
  explanation?: string
  internalComment?: string
  generatedText?: string
}
export type Policy = {
  objectType: string
  fields: z.ZodObject
  administrative?: boolean
  generated?: boolean
  reasons?: readonly string[]
}
export type Policies = ReadonlyMap<string, Policy>
export type Operation = { id: string, actor: Actor }
export type Outcome = 'SUCCESS' | 'DENIED' | 'FAILURE'

export class Denied extends Error {
  constructor(readonly code?: string) {
    super('Operation denied')
  }
}
export class SensitiveInput extends Denied {
  constructor() {
    super()
    this.message = 'Remove sensitive information and try again.'
  }
}

function checked<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (!result.success) throw new Error('Invalid audit data')
  return result.data
}

export function operation(actor: Actor): Operation {
  return { id: randomUUID(), actor: checked(actorSchema, actor) }
}

function sensitive(value: string) {
  const text = value.normalize('NFKC').replace(/\s+/gu, ' ')
  return /(?:bearer +\S|(?:password|passwd|token|cookie|secret|пароль)["']? *[:=] *\S|https?:\/\/\S*(?:activat|reset|recover)|argon2(?:id|i|d)\$)/iu.test(text)
}

function safeInput(value: unknown) {
  const text = checked(z.string(), value)
  if (sensitive(text)) throw new SensitiveInput()
  return text
}

function project(policy: Policy, input: unknown): Snapshot {
  if (input === undefined) return {}
  const fields = checked(policy.fields.strip(), input)
  return Object.fromEntries(Object.entries(fields).map(([key, raw]) => {
    const value = checked(scalar, raw)
    return [key, typeof value === 'string' ? safeInput(value) : value]
  }))
}

function changes(policy: Policy, change: Change) {
  const before = project(policy, change.before)
  const after = project(policy, change.after)
  const oldValues = new Map(Object.entries(before))
  const newValues = new Map(Object.entries(after))
  for (const [key, value] of oldValues) {
    if (newValues.get(key) === value) {
      oldValues.delete(key)
      newValues.delete(key)
    }
  }
  return {
    before: oldValues.size ? Object.fromEntries(oldValues) : undefined,
    after: newValues.size ? Object.fromEntries(newValues) : undefined,
  }
}

export function identity(policies: Policies, input: Target) {
  const target = checked(targetSchema, input)
  const policy = policies.get(target.action)
  if (!policy) throw new Error('Unknown audit action')
  return { ...target, objectType: policy.objectType }
}

export function success(policies: Policies, input: Change) {
  const target = identity(policies, input)
  const policy = policies.get(target.action)!
  let explanation, internalComment, generatedText
  if (policy.administrative) {
    explanation = safeInput(input.explanation)
    if (input.internalComment !== undefined) internalComment = safeInput(input.internalComment)
  }
  if (policy.generated && input.generatedText !== undefined) {
    const text = checked(z.string(), input.generatedText)
    generatedText = sensitive(text) ? '[REDACTED]' : text
  }
  return { ...target, ...changes(policy, input), explanation, internalComment, generatedText }
}
