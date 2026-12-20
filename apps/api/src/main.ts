import { createApi } from './app.module'
import { securityKey } from '@infrastructure/config/security'
import { origin } from '@modules/accounts'

async function start() {
  origin()
  securityKey('CSRF_SIGNING_KEY')
  securityKey('RATE_LIMIT_KEY')
  const app = await createApi()
  app.enableShutdownHooks()
  try {
    await app.listen(3000, '127.0.0.1')
  } catch (error) {
    await app.close()
    throw error
  }
}

start().catch(() => {
  console.error('API startup failed. Check DATABASE_URL, APP_ORIGIN, server keys and port 3000.')
  process.exitCode = 1
})
