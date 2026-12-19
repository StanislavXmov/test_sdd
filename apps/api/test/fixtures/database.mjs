import { GenericContainer, Wait } from 'testcontainers'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import pg from 'pg'

export async function withDatabase(check) {
  const password = randomUUID()
  const image = parse(readFileSync('compose.yaml', 'utf8')).services.db.image
  const db = await new GenericContainer(image)
    .withEnvironment({ POSTGRES_PASSWORD: password })
    .withExposedPorts(5432)
    .withWaitStrategy(Wait.forLogMessage('database system is ready to accept connections', 2))
    .start()
  const url = 'postgres://postgres:' + password + '@' + db.getHost() + ':' + db.getMappedPort(5432) + '/postgres'
  const pool = new pg.Pool({connectionString: url})
  const runtimePassword = randomUUID()
  const runtime = new pg.Pool({connectionString: url.replace('postgres:' + password, 'rooms_runtime:' + runtimePassword), max: 1, connectionTimeoutMillis: 2000})
  try {
    await pool.query("CREATE ROLE rooms_runtime LOGIN PASSWORD '" + runtimePassword + "'")
    await check({ db, pool, runtime, url })
  } finally {
    try {
      await Promise.all([runtime.end(), pool.end()])
    } finally {
      await db.stop()
    }
  }
}
