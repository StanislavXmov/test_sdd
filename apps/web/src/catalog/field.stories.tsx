import { Field } from '../components/ui/field'

export default { title: 'GRID/Field' }

function Example({ disabled, error }: { disabled?: boolean, error?: string }) {
  return <main className="mx-auto max-w-lg p-space-24">
    <h1 className="entry mb-space-24">GRID / Field</h1>
    <Field disabled={disabled} error={error} defaultValue="Ёлки и клёны"
      label="Название переговорной для встреч с сотрудниками отдела разработки"
      hint="Укажите корпус и этаж, например «Северный корпус, этаж 3»." />
  </main>
}

export const Default = { render: Example }
export const Focused = { render: Example, play: () => document.querySelector<HTMLInputElement>('#storybook-root main input')?.focus() }
export const Error = { render: () => <Example error="Такое название уже есть. Добавьте номер комнаты или выберите другое название." /> }
export const Disabled = { render: () => <Example disabled /> }
