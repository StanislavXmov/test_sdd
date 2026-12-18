import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'

const marker = 'synthetic-server-value-49'
const env = { ...process.env, DATABASE_URL: marker, MIGRATION_DATABASE_URL: marker, POSTGRES_PASSWORD: marker, TURBO_FORCE: 'true' }
for (const gate of ['lint', 'typecheck', 'build', 'storybook:build', 'storybook:test', 'test']) {
  console.log('Checking', gate)
  const result = spawnSync(process.execPath, [process.env.npm_execpath, gate], { env, stdio: 'inherit' })
  if (result.status !== 0) {
    console.error('Failed gate:', gate)
    process.exit(1)
  }
}
for (const file of readdirSync('apps/web/dist/assets')) {
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- names from the build directory only
  if (readFileSync('apps/web/dist/assets/' + file).includes(marker)) {
    throw new Error('Server configuration reached the browser bundle')
  }
}
