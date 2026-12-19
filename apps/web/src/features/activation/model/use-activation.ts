import { useEffect, useReducer, useRef } from 'react'
import { getCsrfProof } from '@shared/api/csrf'
import { activate, validateLink } from '../api/activation.api'
import { activationReducer, initialState, type PasswordCode } from './activation.reducer'

type Operation = { type: 'check' } | { type: 'submit'; password: string }

export function useActivation(takeToken: () => string) {
  const [state, dispatch] = useReducer(activationReducer, initialState)
  const credentials = useRef({ token: '', proof: '' })
  const pending = useRef<AbortController | null>(null)

  function forget() {
    credentials.current.token = ''
    credentials.current.proof = ''
  }

  async function run(operation: Operation): Promise<PasswordCode | undefined> {
    const link = credentials.current
    if (pending.current || !link.token) return
    if (operation.type === 'submit' && (state.status !== 'form' || !operation.password || !link.proof)) return
    const controller = new AbortController()
    const { signal } = controller
    pending.current = controller
    try {
      if (operation.type === 'check') {
        dispatch({ type: 'check' })
        if (!link.proof) {
          const result = await getCsrfProof(signal)
          if (signal.aborted) return
          if ('code' in result) {
            dispatch({ type: 'failure', code: result.code })
            return
          }
          link.proof = result.csrfToken
        }
      }
      const result = operation.type === 'check'
        ? await validateLink(link.token, link.proof, signal)
        : await activate(link.token, operation.password, link.proof, signal)
      if (signal.aborted) return
      if ('valid' in result) {
        dispatch({ type: 'valid' })
      } else if ('activated' in result) {
        forget()
        dispatch({ type: 'activated' })
      } else if ('seconds' in result) {
        dispatch({ type: 'throttled', seconds: result.seconds })
      } else {
        const { code } = result
        switch (code) {
          case 'PASSWORD_TOO_SHORT':
          case 'PASSWORD_TOO_LONG':
          case 'PASSWORD_BLOCKED':
            return code
          case 'INVALID_ACTIVATION_TOKEN':
          case 'INVALID_REQUEST':
          case 'ORIGIN_REJECTED':
            forget()
            break
          case 'CSRF_INVALID':
            link.proof = ''
            break
          default:
            if (operation.type === 'submit') link.proof = ''
        }
        dispatch({ type: 'failure', code })
      }
    } catch {
      if (signal.aborted) return
      if (operation.type === 'submit') link.proof = ''
      dispatch({ type: 'failure', code: 'SERVICE_UNAVAILABLE' })
    } finally {
      if (pending.current === controller) pending.current = null
    }
  }

  useEffect(() => {
    let active = true
    function dispose() {
      active = false
      pending.current?.abort()
      pending.current = null
      forget()
    }
    function onPageHide() {
      dispose()
      dispatch({ type: 'clear' })
    }
    // Let Strict Mode discard its first effect before consuming the one-shot link.
    queueMicrotask(() => {
      if (!active) return
      credentials.current.token = takeToken()
      if (credentials.current.token) void run({ type: 'check' })
      else dispatch({ type: 'clear' })
    })
    window.addEventListener('pagehide', onPageHide)
    return () => {
      window.removeEventListener('pagehide', onPageHide)
      dispose()
    }
  }, [])

  return {
    state,
    retry: () => { void run({ type: 'check' }) },
    submit: (password: string) => run({ type: 'submit', password }),
  }
}
