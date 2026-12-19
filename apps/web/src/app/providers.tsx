import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { ActivationLink } from '@shared/activation-link'
import { router } from './router'

const client = new QueryClient({
  defaultOptions: { mutations: { retry: false } },
})

export function Providers({ takeToken }: { takeToken: () => string }) {
  return (
    <QueryClientProvider client={client}>
      <ActivationLink.Provider value={takeToken}>
        <RouterProvider router={router} />
      </ActivationLink.Provider>
    </QueryClientProvider>
  )
}
