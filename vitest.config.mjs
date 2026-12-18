import { fileURLToPath } from 'node:url'

export default {
  resolve: {
    alias: {
      '@modules': fileURLToPath(new URL('./apps/api/src/modules', import.meta.url)),
      '@infrastructure': fileURLToPath(new URL('./apps/api/src/infrastructure', import.meta.url)),
    },
  },
}
