import { GenericContainer, Wait } from 'testcontainers'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import pg from 'pg'

// Only the single-session runtime pools in this disposable database see the test clock.
export async function installClock(pool,...sessions) {
  await pool.query(`
    CREATE SCHEMA fixture;
    GRANT USAGE ON SCHEMA fixture TO rooms_runtime;
    CREATE FUNCTION fixture.clock_timestamp() RETURNS timestamptz LANGUAGE sql AS
      $$ SELECT current_setting('fixture.instant')::timestamptz $$;
    CREATE FUNCTION fixture.statement_timestamp() RETURNS timestamptz LANGUAGE sql AS
      $$ SELECT fixture.clock_timestamp() $$`)
  for(const session of sessions) await session.query('SET search_path = fixture, pg_catalog, public')
  const advance=async seconds=>{
    for(const session of sessions) {
      await session.query(`SELECT set_config('fixture.instant',
        (timestamptz '2030-01-01 00:00:00+00' + $1 * interval '1 second')::text,false)`,[seconds])
    }
  }
  await advance(0)
  return advance
}

export function independentPool(runtime) {
  return new pg.Pool({...runtime.options,password:runtime.options.password})
}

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
  const runtime = new pg.Pool({connectionString: url.replace('postgres:' + password, 'rooms_runtime:' + runtimePassword),
    max: 1, idleTimeoutMillis: 0, connectionTimeoutMillis: 2000})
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
