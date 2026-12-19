import { Ready, Unavailable, type Readiness } from '@rooms/contracts'
import { request } from '@shared/api/http-client'

export function getReadiness(signal: AbortSignal): Promise<Readiness> {
  return request('/api/health/ready', { method: 'GET', signal }, ({ status, data }) => {
    switch (status) {
      case 200: return Ready.parse(data)
      case 503: return Unavailable.parse(data)
      default: throw new Error()
    }
  })
}
