import { useLayoutEffect, useRef } from 'react'
import { useForm, useSelector } from '@tanstack/react-form'
import { SetPassword } from '@rooms/contracts'
import { Button } from '@shared/ui/button'
import { Field } from '@shared/ui/field'
import { messages } from '../messages'
import type { PasswordCode } from '../model/activation.reducer'
import { passwordStrength } from '../model/password-strength'

const requiredPassword = SetPassword.shape.password.min(1)

type Props = { submit: (password: string) => Promise<PasswordCode | undefined> }

export function PasswordForm({ submit }: Props) {
  // Development form snapshots may be queued for DevTools. Store only the
  // advisory rating in TanStack Form and read the secret from the input.
  const input = useRef<HTMLInputElement>(null)
  const form = useForm({
    defaultValues: { password: { strength: '' } },
    onSubmit: async ({ formApi }) => {
      const element = input.current
      if (!element?.value) return
      const error = await submit(element.value)
      if (input.current !== element) return
      if (error) {
        formApi.setFieldMeta('password', meta => ({
          ...meta,
          errorMap: { ...meta.errorMap, onSubmit: Reflect.get(messages, error) },
        }))
      } else {
        element.value = ''
        formApi.reset()
      }
    },
  })

  // Pending controls cannot receive focus until the submission settles.
  const needsCorrection = useSelector(form.store, state =>
    !state.isSubmitting && Boolean(state.fieldMeta.password?.errorMap.onSubmit))
  useLayoutEffect(() => {
    if (needsCorrection) input.current?.focus()
  }, [needsCorrection])

  useLayoutEffect(() => {
    const element = input.current
    return () => {
      if (element) element.value = ''
    }
  }, [])

  return (
    <form className="grid gap-space-16" onSubmit={event => {
      event.preventDefault()
      if (!form.state.isSubmitting) void form.handleSubmit()
    }}>
      <form.Subscribe selector={state => state.isSubmitting}>
        {pending => (
          <form.Field name="password" validators={{
            onSubmit: () => requiredPassword.safeParse(input.current?.value).success ? undefined : 'Введите пароль.',
          }}>
            {field => (
              <>
                <Field label="Новый пароль" type="password" autoComplete="new-password"
                  hint="От 15 до 128 символов. Можно использовать пробелы."
                  ref={input} disabled={pending}
                  error={field.state.meta.errorMap.onSubmit}
                  onValueChange={value => field.handleChange({ strength: value ? passwordStrength(value) : '' })} />
                <p className="label text-muted" aria-live="polite">
                  {field.state.value.strength
                    ? 'Оценка надёжности: ' + field.state.value.strength
                    : 'Используйте уникальную парольную фразу.'}
                </p>
                {/* Password managers can populate the DOM without a change event.
                    Validate the actual input on submit, independently of the rating. */}
                <Button type="submit" pending={pending}>
                  Установить пароль
                </Button>
              </>
            )}
          </form.Field>
        )}
      </form.Subscribe>
    </form>
  )
}
