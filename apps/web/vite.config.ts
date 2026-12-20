import { defineConfig } from 'vite'
import { localHttps } from './local-https.ts'
import tailwind from '@tailwindcss/vite'
import { tanstackRouterGenerator } from '@tanstack/router-plugin/vite'
import { webAliases } from './web-aliases.ts'
import { assertProductionModule } from './production-isolation.ts'

export default defineConfig({
  resolve: { alias: webAliases },
  // Discover lazy form dependencies up front. A late optimizer reload would
  // discard the in-memory link after the URL fragment has been removed.
  optimizeDeps: {
    include: ['@rooms/contracts', '@tanstack/react-form', '@base-ui/react/button', '@base-ui/react/input'],
  },
  plugins: [localHttps(), tanstackRouterGenerator(), tailwind(), {
    name: 'production-isolation',
    apply: 'build',
    generateBundle(_, bundle) {
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue
        for (const id of Object.keys(chunk.modules)) assertProductionModule(id)
      }
    },
  }],
  server: {
    host: '127.0.0.1',
    strictPort: true,
    proxy: { '/api': 'http://127.0.0.1:3000' },
  },
})
