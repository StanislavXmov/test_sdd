import { useQuery } from '@tanstack/react-query'
import { readinessQuery } from '../api/health.queries'

export function HealthPage() {
  const { data, isFetching, isSuccess } = useQuery(readinessQuery)
  const message = isFetching
    ? 'Проверяем подключение…'
    : isSuccess && data.status === 'ready'
      ? 'Сервис доступен'
      : 'Сервис временно недоступен'

  return <section className="border-l-4 border-accent pl-space-16">
    <h1 className="display">Переговорные</h1>
    <p className="label mt-space-8" role="status">{message}</p>
  </section>
}
