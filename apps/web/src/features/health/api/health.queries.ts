import { queryOptions } from '@tanstack/react-query'
import { getReadiness } from './health.api'

// Probe once on entry, including when the browser reports it is offline.
export const readinessQuery = queryOptions({
  queryKey: ['health', 'ready'],
  queryFn: ({ signal }) => getReadiness(signal),
  networkMode: 'always',
  retry: false,
  gcTime: 0,
  refetchOnMount: 'always',
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
})
