import { createApi } from './app.module'

async function start() {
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
  console.error('API startup failed. Check DATABASE_URL and port 3000.')
  process.exitCode = 1
})
