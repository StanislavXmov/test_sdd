import { defineConfig, loadEnv, type Plugin } from 'vite'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createSecureContext } from 'node:tls'
import tailwind from '@tailwindcss/vite'
import { tanstackRouterGenerator } from '@tanstack/router-plugin/vite'
import { webAliases } from './web-aliases.ts'

const root = fileURLToPath(new URL('../../', import.meta.url))
const localHttps: Plugin = {
  name: 'rooms-local-https',
  apply: 'serve',
  config(config, env) {
    const port = config.server?.port ?? 5173
    const host = config.server?.host ?? '127.0.0.1'
    const expected = 'https://' + host + ':' + port
    const configured = loadEnv(env.mode, root, 'APP_ORIGIN').APP_ORIGIN
    if (host !== '127.0.0.1' || !port || !configured ||
        (configured !== expected && configured !== expected + '/')) {
      throw new Error('APP_ORIGIN does not match the development server origin')
    }
    try {
      const https = {
        // eslint-disable-next-line security/detect-non-literal-fs-filename -- fixed project certificate URL
        cert: readFileSync(new URL('../../.certs/localhost.pem', import.meta.url)),
        // eslint-disable-next-line security/detect-non-literal-fs-filename -- fixed project key URL
        key: readFileSync(new URL('../../.certs/localhost-key.pem', import.meta.url)),
      }
      createSecureContext(https)
      return { server: { https, port, strictPort:true, headers:{
        'Cache-Control':'no-store', 'Referrer-Policy':'no-referrer',
      } } }
    } catch { throw new Error('Missing or invalid local TLS certificate or key') }
  },
}

export default defineConfig({
  resolve: { alias: webAliases },
  // Discover lazy form dependencies up front. A late optimizer reload would
  // discard the in-memory link after the URL fragment has been removed.
  optimizeDeps: {
    include: ['@rooms/contracts', '@tanstack/react-form', '@base-ui/react/button', '@base-ui/react/input'],
  },
  plugins: [localHttps, tanstackRouterGenerator(), tailwind(), {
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
