import {
  BadInput, Forbidden, Internal, Outage, PasswordIssue, RetryAfter, Throttled, ValidLink,
} from '@rooms/contracts'
import { request } from '@shared/api/http-client'

function failure(status: number, data: unknown, headers: Headers) {
  switch (status) {
    case 400: return BadInput.parse(data)
    case 403: return Forbidden.parse(data)
    case 429: {
      const seconds = Number(RetryAfter.parse(headers.get('Retry-After')))
      if (!Number.isSafeInteger(seconds)) throw new Error()
      return { ...Throttled.parse(data), seconds }
    }
    case 500: return Internal.parse(data)
    case 503: return Outage.parse(data)
    default: throw new Error()
  }
}

export function validateLink(token: string, proof: string, signal?: AbortSignal) {
  return request('/api/accounts/activation/validate', {
    method: 'POST', body: { token }, proof, signal,
  }, ({ status, data, headers }) =>
    status === 200 ? ValidLink.parse(data) : failure(status, data, headers))
}

export function activate(token: string, password: string, proof: string, signal?: AbortSignal) {
  return request('/api/accounts/activate', {
    method: 'POST', body: { token, password }, proof, signal,
  }, ({ status, data, headers }) => {
    if (status === 204) return { activated: true } as const
    if (status === 422) return PasswordIssue.parse(data)
    return failure(status, data, headers)
  })
}
