// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import { Field } from '@shared/ui/field'

test('validation transition preserves input and restores only its own hint', () => {
  const fields = (error?: string) => <>
    <Field label="Зал" hint="Название" error={error} />
    <Field label="Этаж" hint="Номер" />
  </>
  const view = render(fields())
  const room = view.getByLabelText('Зал') as HTMLInputElement
  const floor = view.getByLabelText('Этаж')
  fireEvent.change(room, { target: { value: 'Ёлки' } })
  for (const error of ['Занято', undefined]) {
    view.rerender(fields(error))
    expect(view.getByRole('textbox', { name: 'Зал', description: error || 'Название' })).toBe(room)
    expect(room.value).toBe('Ёлки')
    expect(room.getAttribute('aria-invalid')).toBe(String(Boolean(error)))
    expect(view.getByRole('textbox', { name: 'Этаж', description: 'Номер' })).toBe(floor)
    expect(view.queryByText(error ? 'Название' : 'Занято')).toBeNull()
  }
})
