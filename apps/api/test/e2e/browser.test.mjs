import { test } from 'vitest'
import { createApi } from '../../dist/app.module.js'
import { smoke } from '../../../web/smoke.mjs'
import { withDatabase } from '../fixtures/database.mjs'

test('browser loads the API through the development proxy', () => withDatabase(async ({ runtime }) => {
  const api = await createApi(runtime)
  try {
    await api.listen(3000, '127.0.0.1')
    await smoke()
  } finally {
    await api.close()
  }
}), 120000)
