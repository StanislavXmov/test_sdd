import { Pool } from 'pg'
import { databaseUrl } from './config'
import { createApi } from './health'

async function start() {
  const pool = new Pool({ connectionString: databaseUrl(), connectionTimeoutMillis: 2000 })
  pool.on('error', () => console.error('Database connection lost'))
  const app = await createApi(pool)
  await app.listen(3000, '127.0.0.1')
}

start().catch(() => {
  console.error('API startup failed. Check DATABASE_URL and port 3000.')
  process.exitCode = 1
})
