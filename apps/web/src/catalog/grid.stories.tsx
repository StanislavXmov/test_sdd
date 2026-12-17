import theme from '../theme.css?raw'

export default { title: 'GRID' }

const tokens = Array.from(theme.matchAll(/--([\w-]+): ([^;]+);/g))
const sample = 'Ёлки и клёны — переговорная № 12, этаж 3. Съёмка с 09:00 до 10:45!'

function FoundationsView() {
  return <main className="mx-auto max-w-6xl p-space-24">
    <h1 className="display border-t-4 border-accent pt-space-16">GRID / Переговорные</h1>
    <section className="my-space-32 grid gap-space-12">
      {['display', 'label', 'entry', 'hint'].map(role =>
        <p key={role} className={role}>{sample}</p>)}
    </section>
    <h2 className="entry mb-space-12">GRID / 43 VARIABLES</h2>
    <dl className="grid gap-x-space-24 md:grid-cols-2 lg:grid-cols-3">
      {tokens.map(([, key, raw]) => {
        const name = key.replace(/^color-grid-|^spacing-/, '').replace(/^color-/, 'color/')
        const source = raw.replace(/^var\(--color-grid-(.+)\)$/, '$1')
        return <div key={key} data-token={key} className="flex items-center justify-between gap-space-8 border-t border-line py-space-8">
          <dt className="label">{name}</dt>
          <dd className="hint flex items-center gap-space-8">{source}
            {key.startsWith('color-') ? <span className="size-space-24 border border-line" style={{ background: 'var(--' + key + ')' }}/> : null}
          </dd>
        </div>
      })}
    </dl>
  </main>
}

export const Foundations = { render: FoundationsView }
