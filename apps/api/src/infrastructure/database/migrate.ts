import { join } from 'node:path'
import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { databaseUrl } from '@infrastructure/config/database.config'

async function run() {
  const pool = new Pool({ connectionString: databaseUrl('MIGRATION_DATABASE_URL'), connectionTimeoutMillis: 3000 })
  try {
    await migrate(drizzle(pool), { migrationsFolder: join(__dirname, '../../../drizzle') })
  } finally {
    await pool.end()
  }
}

run().catch(() => {
  console.error('Migration failed. Check MIGRATION_DATABASE_URL, roles and database availability.')
  process.exitCode = 1
})
