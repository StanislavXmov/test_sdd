import { join } from 'node:path'
import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { databaseUrl } from './config'

async function run() {
  const pool = new Pool({ connectionString: databaseUrl(), connectionTimeoutMillis: 3000 })
  try {
    await migrate(drizzle(pool), { migrationsFolder: join(__dirname, '../drizzle') })
  } finally {
    await pool.end()
  }
}

run().catch(() => {
  console.error('Migration failed. Check DATABASE_URL and database availability.')
  process.exitCode = 1
})
