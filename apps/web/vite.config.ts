import { defineConfig } from 'vite'
import tailwind from '@tailwindcss/vite'

export default defineConfig({
  plugins: [tailwind(), {
    name: 'production-isolation',
    apply: 'build',
    generateBundle(_, bundle) {
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue
        for (const id of Object.keys(chunk.modules)) {
          if (/storybook|\.stories\.|\/(catalog|fixtures)\//i.test(id.replaceAll('\\', '/'))) {
            this.error(`Preview module in production: ${id}`)
          }
        }
      }
    },
  }],
  server: {
    host: '127.0.0.1',
    strictPort: true,
    proxy: { '/api': 'http://127.0.0.1:3000' },
  },
})
