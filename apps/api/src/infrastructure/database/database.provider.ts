import { Pool } from 'pg'
import { databaseUrl } from '@infrastructure/config/database.config'

export function createPool() {
  const pool = new Pool({ connectionString: databaseUrl(), connectionTimeoutMillis: 2000 })
  pool.on('error', () => console.error('Database connection lost'))
  return pool
}
