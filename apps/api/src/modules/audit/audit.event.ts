import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { actorSchema, targetSchema, scalar, type Change, type Operation,
  type Policies, type Policy, type Snapshot, type Target } from './audit.types'
import { safeInput, sensitive } from './audit.redaction'

function checked<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (!result.success) throw new Error('Invalid audit data')
  return result.data
}

export function operation(actor: unknown): Operation {
  return { id: randomUUID(), actor: checked(actorSchema, actor) }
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
