import { Button as ButtonPrimitive } from '@base-ui/react/button'

type ButtonProps = {
  children: string
  onClick?: () => void
  type?: 'button' | 'submit'
  disabled?: boolean
  pending?: boolean
}

export function Button({ children, onClick, disabled, pending, type='button' }: ButtonProps) {
  return <>
    <ButtonPrimitive type={type} data-slot="button"
      className="label min-h-control-md max-w-full rounded-control bg-accent px-space-16 py-space-8 text-ink enabled:hover:bg-ink enabled:hover:text-inverse focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:bg-surface-strong disabled:text-muted"
      disabled={disabled || pending} aria-busy={pending} onClick={onClick}>
      {children}
    </ButtonPrimitive>
    {pending ? <span className="hint" role="status">Выполняется…</span> : null}
  </>
}
