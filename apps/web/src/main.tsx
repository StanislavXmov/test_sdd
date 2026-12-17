import React from 'react'
import { createRoot } from 'react-dom/client'
import type { Readiness } from '@rooms/contracts'
import './style.css'

function App() {
  const [message, setMessage] = React.useState('Проверяем подключение…')
  React.useEffect(() => {
    fetch('/api/health/ready').then(async response => {
      if (!response.ok) throw new Error()
      const state: Readiness = await response.json()
      if (state.status !== 'ready') throw new Error()
      setMessage('Сервис доступен')
    }).catch(() => setMessage('Сервис временно недоступен'))
  }, [])
  return <section className="border-l-4 border-accent pl-space-16">
    <h1 className="display">Переговорные</h1>
    <p className="label mt-space-8" role="status">{message}</p>
  </section>
}

createRoot(document.getElementById('root')!).render(<App />)
