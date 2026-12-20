import { rootCertificates } from 'node:tls'
import { afterEach, expect, test, vi } from 'vitest'
import { resolveConfig, type ServerOptions } from 'vite'
import catalog from '../../.storybook/main'
import { localHttps } from '../../local-https'

const origin = 'https://127.0.0.1:5173'
const originError = 'APP_ORIGIN does not match the development server origin'
const tlsError = 'Missing or invalid local TLS certificate or key'

afterEach(() => {
  vi.unstubAllEnvs()
})

// Resolve the real serve hook without binding a port or touching local keys.
function configure(read: () => { cert: Buffer; key: Buffer }, server: ServerOptions = {}) {
  return resolveConfig({ configFile: false, envFile: false, plugins: [localHttps(read)], server }, 'serve')
}

function missing(): never {
  throw new Error('synthetic private file path')
}

test.each<[string, ServerOptions]>([
  ['', {}],
  ['http://127.0.0.1:5173', {}],
  ['https://localhost:5173', {}],
  ['https://127.0.0.1:5183', {}],
  [origin + '/activate', {}],
  [origin + '?override=1', {}],
  [origin, { host: '0.0.0.0' }],
  [origin, { port: 5183 }],
  [origin, { port: 0 }],
])('rejects origin or bind mismatch before TLS setup (case %#)', async (configured, server) => {
  vi.stubEnv('APP_ORIGIN', configured)
  const read = vi.fn(missing)
  await expect(configure(read, server)).rejects.toMatchObject({ message: originError })
  expect(read).not.toHaveBeenCalled()
  expect(process.env.APP_ORIGIN).toBe(configured)
})

test.each([5173, 5183])('missing TLS material stops startup on matching port %i', async port => {
  vi.stubEnv('APP_ORIGIN', 'https://127.0.0.1:' + port + '/')
  const read = vi.fn(missing)
  await expect(configure(read, { port })).rejects.toMatchObject({ message: tlsError })
  expect(read).toHaveBeenCalledTimes(1)
})

test.each(['invalid PEM', rootCertificates[0]])('rejects unusable certificates safely (case %#)', async pem => {
  vi.stubEnv('APP_ORIGIN', origin)
  const read = () => ({ cert: Buffer.from(pem), key: Buffer.from('synthetic private material') })
  await expect(configure(read)).rejects.toMatchObject({ message: tlsError })
})

test('Storybook can serve without the application origin or keys', async () => {
  vi.stubEnv('APP_ORIGIN', '')
  const read = vi.fn(missing)
  const config = await catalog.viteFinal({ plugins: [localHttps(read)] })
  const resolved = await resolveConfig({ ...config, configFile: false, envFile: false }, 'serve')
  expect(resolved.plugins.some(plugin => plugin.name === 'rooms-local-https')).toBe(false)
  expect(read).not.toHaveBeenCalled()
})

test('the application build does not load development TLS material', async () => {
  vi.stubEnv('APP_ORIGIN', '')
  const read = vi.fn(missing)
  const resolved = await resolveConfig({
    configFile: false, envFile: false, plugins: [localHttps(read)],
  }, 'build')
  expect(resolved.plugins.some(plugin => plugin.name === 'rooms-local-https')).toBe(false)
  expect(read).not.toHaveBeenCalled()
})
