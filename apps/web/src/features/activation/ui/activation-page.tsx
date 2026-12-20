import { Button } from '@shared/ui/button'
import { feedback, retryLabel } from '../messages'
import { useActivation } from '../model/use-activation'
import { PasswordForm } from './password-form'

export function ActivationPage({ takeToken }: { takeToken: () => string }) {
  const { state, submit, retry } = useActivation(takeToken)
  const message = feedback(state)
  const action = retryLabel(state)
  return (
    <section className="activation" aria-labelledby="activation-title">
      <p className="entry text-muted">Переговорные / Первый вход</p>
      <h1 id="activation-title">
        {state.status === 'success' ? 'Учётная запись активирована' : 'Активация учётной записи'}
      </h1>
      {message && <p role="status">{message}</p>}
      {action && <Button onClick={retry} disabled={state.status === 'throttled' && state.seconds > 0}>
        {action}
      </Button>}
      {state.status === 'form' && <PasswordForm submit={submit} />}
    </section>
  )
}
