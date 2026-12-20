import { z } from 'zod'

// Structural validation only. Password policy follows the link eligibility check.
export const CheckLink = z.strictObject({ token: z.string() })
export const SetPassword = CheckLink.extend({ password: z.string() })
export const CsrfProof = z.strictObject({ csrfToken: z.string().min(1) })
export const ValidLink = z.strictObject({ valid: z.literal(true) })
export const RetryAfter = z.string().regex(/^[1-9][0-9]*$/)
export const BadInput = z.strictObject({ code: z.enum(['INVALID_REQUEST', 'INVALID_ACTIVATION_TOKEN']) })
export const Forbidden = z.strictObject({ code: z.enum(['ORIGIN_REJECTED', 'CSRF_INVALID']) })
export const PasswordIssue = z.strictObject({
  code: z.enum(['PASSWORD_TOO_SHORT', 'PASSWORD_TOO_LONG', 'PASSWORD_BLOCKED']),
})
export const Throttled = z.strictObject({ code: z.literal('RATE_LIMIT_EXCEEDED') })
export const Internal = z.strictObject({ code: z.literal('INTERNAL_ERROR') })
export const Outage = z.strictObject({ code: z.literal('SERVICE_UNAVAILABLE') })
export const ActivationError = z.union([BadInput, Forbidden, PasswordIssue, Throttled, Internal, Outage])
export type ActivationCode = z.infer<typeof ActivationError>['code']

const schemas = { CheckLink, SetPassword, CsrfProof, ValidLink, BadInput, Forbidden, PasswordIssue, Throttled, Internal, Outage }
export const activationSchemas = Object.fromEntries(
  Object.entries(schemas).map(([name, schema]) => [name, z.toJSONSchema(schema)]),
)

function content(name: keyof typeof schemas) {
  return { 'application/json': { schema: { $ref: '#/components/schemas/' + name } } }
}

function response(name: keyof typeof schemas) {
  return { description: name, content: content(name) }
}

const errors = { 500: response('Internal'), 503: response('Outage') }
const postErrors = {
  ...errors,
  400: response('BadInput'),
  403: response('Forbidden'),
  429: {
    ...response('Throttled'),
    headers: { 'Retry-After': { required: true, schema: z.toJSONSchema(RetryAfter) } },
  },
}
const parameters = ['Origin', 'X-CSRF-Token'].map(name => ({
  in: 'header', name, required: true, schema: { type: 'string', minLength: 1 },
}))

export const activationPaths = {
  '/api/security/csrf': { get: { responses: { 200: response('CsrfProof'), ...errors } } },
  '/api/accounts/activation/validate': {
    post: {
      parameters, requestBody: { required: true, content: content('CheckLink') },
      responses: { 200: response('ValidLink'), ...postErrors },
    },
  },
  '/api/accounts/activate': {
    post: {
      parameters, requestBody: { required: true, content: content('SetPassword') },
      responses: { 204: { description: 'Activated' }, 422: response('PasswordIssue'), ...postErrors },
    },
  },
}
