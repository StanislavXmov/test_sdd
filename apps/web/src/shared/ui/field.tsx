import { useId, type Ref } from 'react'
import { Input as InputPrimitive } from '@base-ui/react/input'

type FieldProps = Pick<InputPrimitive.Props, 'value' | 'defaultValue' | 'onValueChange' | 'disabled'> & {
  ref?: Ref<HTMLInputElement>
  label: string
  hint: string
  error?: string
  type?: 'text' | 'password'
  autoComplete?: 'new-password'
}

export function Field({ label, hint, error, ...props }: FieldProps) {
  const id = useId()
  const description = id + '-description'
  return <div className="grid gap-space-4">
    <label className="label" htmlFor={id}>{label}</label>
    <InputPrimitive type="text" {...props} data-slot="input" id={id}
      aria-invalid={Boolean(error)} aria-describedby={description}
      className="entry h-control-md w-full min-w-0 rounded-control border border-disabled bg-canvas px-space-12 focus:border-accent focus:ring-1 focus:ring-inset focus:ring-accent focus:outline-2 focus:outline-offset-2 focus:outline-ink aria-invalid:border-danger aria-invalid:ring-1 aria-invalid:ring-inset aria-invalid:ring-danger disabled:bg-surface-strong disabled:text-muted" />
    <p id={description} aria-live="polite" aria-atomic="true"
      className={error ? 'hint text-danger' : 'hint text-muted'}>{error || hint}</p>
  </div>
}
