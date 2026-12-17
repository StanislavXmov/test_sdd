import { useState } from 'react'
import { Button } from '../components/ui/button'

export default { title: 'GRID/Button' }

function Example({ disabled, pending, hover }: { disabled?: boolean, pending?: boolean, hover?: boolean }) {
  const [count, setCount] = useState(0)
  return <main className="mx-auto max-w-lg p-space-24">
    <h1 className="entry mb-space-24">GRID / Button MD</h1>
    <div className={`grid min-h-control-lg max-w-[300px] items-center gap-space-12 p-space-4 ${hover ? '[&>button]:bg-ink [&>button]:text-inverse' : ''}`}>
      <Button disabled={disabled} pending={pending} onClick={() => setCount(n => n + 1)}>Продолжить</Button>
    </div>
    <p className="hint mt-space-16 text-muted">Нажатий — {count}</p>
  </main>
}

export const Default = { render: Example }
export const Hover = { render: () => <Example hover /> }
export const Focus = { render: Example, play: () => document.querySelector<HTMLButtonElement>('#storybook-root main button')?.focus() }
export const Disabled = { render: () => <Example disabled /> }
export const Pending = { render: () => <Example pending /> }
