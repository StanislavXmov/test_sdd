import type { ActivationCode } from '@rooms/contracts'

export type PasswordCode = Extract<ActivationCode, `PASSWORD_${string}`>
type Refusal = 'INVALID_REQUEST' | 'INVALID_ACTIVATION_TOKEN' | 'ORIGIN_REJECTED'
type Outage = 'INTERNAL_ERROR' | 'SERVICE_UNAVAILABLE'

export type ActivationState =
  | { status: 'missing' | 'form' | 'success' }
  | { status: 'checking'; uncertain: boolean }
  | { status: 'retry'; uncertain: boolean; code: Outage | 'CSRF_INVALID' }
  | { status: 'throttled'; uncertain: boolean; seconds: number }
  | { status: 'invalid'; uncertain: boolean; code: Refusal }

export type ActivationEvent =
  | { type: 'clear' | 'check' | 'valid' | 'activated' }
  | { type: 'failure'; code: Outage | Refusal | 'CSRF_INVALID' }
  | { type: 'throttled'; seconds: number }
  | { type: 'waitElapsed'; seconds: number }

export const initialState: ActivationState = { status: 'checking', uncertain: false }

export function activationReducer(state: ActivationState, event: ActivationEvent): ActivationState {
  if (event.type === 'clear') return { status: 'missing' }
  if (event.type === 'waitElapsed') {
    return state.status === 'throttled'
      ? { ...state, seconds: Math.max(0, state.seconds - event.seconds) }
      : state
  }
  if (state.status === 'throttled' && state.seconds > 0) return state
  if (state.status === 'retry' || state.status === 'throttled') {
    return event.type === 'check' ? { status: 'checking', uncertain: state.uncertain } : state
  }
  if (state.status !== 'checking' && state.status !== 'form') return state
  const uncertain = state.status === 'checking' && state.uncertain
  switch (event.type) {
    case 'check': return state
    case 'valid': return { status: 'form' }
    case 'activated': return state.status === 'form' ? { status: 'success' } : state
    case 'throttled': return { status: 'throttled', seconds: event.seconds, uncertain }
    case 'failure': {
      const { code } = event
      if (code === 'INTERNAL_ERROR' || code === 'SERVICE_UNAVAILABLE') {
        return { status: 'retry', code, uncertain: uncertain || state.status === 'form' }
      }
      if (code === 'CSRF_INVALID') return { status: 'retry', code, uncertain }
      return { status: 'invalid', code, uncertain }
    }
  }
}
