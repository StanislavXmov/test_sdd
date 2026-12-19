import { fileURLToPath } from 'node:url'
import { webAliases } from './apps/web/web-aliases.ts'

export default {
  resolve: {
    alias: {
      ...webAliases,
      '@modules': fileURLToPath(new URL('./apps/api/src/modules', import.meta.url)),
      '@infrastructure': fileURLToPath(new URL('./apps/api/src/infrastructure', import.meta.url)),
    },
  },
}
