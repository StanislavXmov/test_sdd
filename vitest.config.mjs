import { fileURLToPath } from 'node:url'
import { webAliases } from './apps/web/web-aliases.ts'

export default {
  test: {
    // Let Vite resolve the router's browser conditions in jsdom instead of
    // allowing Node's native loader to select the server-only entry point.
    server: { deps: { inline: ['@tanstack/react-router', '@tanstack/router-core'] } },
  },
  resolve: {
    alias: {
      ...webAliases,
      '@modules': fileURLToPath(new URL('./apps/api/src/modules', import.meta.url)),
      '@infrastructure': fileURLToPath(new URL('./apps/api/src/infrastructure', import.meta.url)),
    },
  },
}
