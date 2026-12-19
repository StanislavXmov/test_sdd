import { z } from 'zod'
import { activationPaths, activationSchemas } from './activation'
export * from './activation'

export const Live = z.strictObject({ status: z.literal('ok') })
export const Ready = z.strictObject({ status: z.literal('ready') })
export const Unavailable = z.strictObject({ status: z.literal('unavailable') })
export type Readiness = z.infer<typeof Ready> | z.infer<typeof Unavailable>

function response(name: string) {
  return { description: name, content: {
    'application/json': { schema: { $ref: '#/components/schemas/' + name } }
  } }
}

export const document = {
  openapi: '3.1.0',
  info: { title: 'Rooms', version: '0.1.0' },
  paths: {
    ...activationPaths,
    '/api/health/live': { get: { responses: { 200: response('Live') } } },
    '/api/health/ready': { get: { responses: { 200: response('Ready'), 503: response('Unavailable') } } },
  },
  components: {
    schemas: { Live: z.toJSONSchema(Live), Ready: z.toJSONSchema(Ready), Unavailable: z.toJSONSchema(Unavailable), ...activationSchemas },
  },
}
