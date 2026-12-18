import { z } from 'zod'

export const actorSchema = z.union([
  z.strictObject({ kind: z.literal('USER'), userId: z.uuid(), role: z.enum(['ADMIN', 'EMPLOYEE']) }),
  z.strictObject({ kind: z.enum(['SYSTEM', 'CLI', 'ANONYMOUS']) }),
])
export const targetSchema = z.object({ action: z.string(), objectId: z.uuid().optional() })
export const scalar = z.union([z.string(), z.number(), z.boolean(), z.null()])
export type Snapshot = Record<string, z.infer<typeof scalar>>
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
