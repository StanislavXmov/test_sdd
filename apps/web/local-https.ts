import { X509Certificate } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createSecureContext } from 'node:tls'
import { fileURLToPath } from 'node:url'
import { loadEnv, type Plugin } from 'vite'

const root = fileURLToPath(new URL('../../', import.meta.url))
const loopback = '127.0.0.1'

function readMaterial(): { cert: Buffer; key: Buffer } {
  return {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- fixed project certificate URL
    cert: readFileSync(new URL('../../.certs/localhost.pem', import.meta.url)),
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- fixed project key URL
    key: readFileSync(new URL('../../.certs/localhost-key.pem', import.meta.url)),
  }
}

export function localHttps(read = readMaterial): Plugin {
  return {
    name: 'rooms-local-https',
    apply: 'serve',
    config(config, env) {
      const port = config.server?.port ?? 5173
      const host = config.server?.host ?? loopback
      const expected = 'https://' + loopback + ':' + port
      const configured = loadEnv(env.mode, root, 'APP_ORIGIN').APP_ORIGIN
      if (host !== loopback || !Number.isInteger(port) || port < 1 || port > 65535 ||
          (configured !== expected && configured !== expected + '/')) {
        throw new Error('APP_ORIGIN does not match the development server origin')
      }

      try {
        const https = read()
        const leaf = new X509Certificate(https.cert)
        const now = Date.now()
        if (!leaf.checkIP(loopback) || now < leaf.validFromDate.getTime() ||
            now >= leaf.validToDate.getTime() || !https.key.length) throw new Error()
        // Check the key pair here. Chromium independently verifies trust.
        createSecureContext(https)
        return { server: {
          host: loopback, port, strictPort: true, https,
          headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
        } }
      } catch {
        throw new Error('Missing or invalid local TLS certificate or key')
      }
    },
  }
}
