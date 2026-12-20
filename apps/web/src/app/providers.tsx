import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, type RouterHistory } from '@tanstack/react-router'
import { ActivationLink } from '@shared/activation-link'
import { createAppRouter } from './router'

export function createApp(takeToken: () => string, history?: RouterHistory) {
  const router = createAppRouter(history)
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  const element = (
    <QueryClientProvider client={client}>
      <ActivationLink.Provider value={takeToken}>
        <RouterProvider router={router} />
      </ActivationLink.Provider>
    </QueryClientProvider>
  )
  return { element, client, router }
}
