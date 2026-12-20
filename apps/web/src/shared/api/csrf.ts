import { CsrfProof, Internal, Outage } from '@rooms/contracts'
import { request } from './http-client'

export function getCsrfProof(signal?: AbortSignal) {
  return request('/api/security/csrf', { method: 'GET', signal }, ({ status, data }) => {
    switch (status) {
      case 200: return CsrfProof.parse(data)
      case 500: return Internal.parse(data)
      case 503: return Outage.parse(data)
      default: throw new Error()
    }
  })
}
