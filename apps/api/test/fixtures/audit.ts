import type { Actor, Policy } from '@modules/audit'
import { z } from 'zod'
import { randomUUID } from 'node:crypto'

export const policies = new Map<string, Policy>([
  ['room.updated', {
    objectType: 'room', fields: z.object({capacity: z.number(), floor: z.number().nullable()}),
    administrative: true, reasons: ['ACCESS_DENIED'],
  }],
  ['job.finished', {objectType: 'job', fields: z.object({}), generated: true}],
])
export const actor = {kind: 'USER', userId: randomUUID(), role: 'ADMIN'} satisfies Actor
export const change = {
  action: 'room.updated', objectId: randomUUID(), explanation: 'Room adjusted',
  internalComment: 'Staff only', before: {capacity: 8, floor: 1}, after: {capacity: 12, floor: 1},
}
export const job = {action: 'job.finished'}
