import { ESLint } from 'eslint'
import { beforeAll, expect, test } from 'vitest'

const eslint = new ESLint()
const filePath = 'apps/api/src/modules/health/example.ts'

// Load the workspace config and TypeScript plugin outside the first import case.
beforeAll(async () => {
  const config = await eslint.calculateConfigForFile(filePath)
  expect(config?.rules?.['api/boundaries']?.[0]).toBe(2)
}, 30_000)

test('feature imports allow local files, workspace packages and public entry points', async () => {
  const [result] = await eslint.lintText(`
    import './health.service'
    import '@rooms/contracts'
    import '@infrastructure/database'
    export { AuditModule } from '@modules/audit'
  `, { filePath })
  expect(result.messages).toEqual([])
})

test.each([
  "import '@modules/audit/audit.repository'",
  "import '../audit/audit.repository'",
  "import '../audit'",
  "import '@modules/health'",
  "import './index'",
  "import type { Actor } from '@modules/audit/audit.types'",
  "export * from '../audit/audit.errors'",
  "export { append } from '@modules/audit/audit.repository'",
  "export type Private = import('../audit/audit.types').Operation",
  "import('../audit/audit.repository')",
])('lint gate rejects %s', async source => {
  const [result] = await eslint.lintText(source, { filePath })
  expect(result.messages).toContainEqual(expect.objectContaining({ ruleId: 'api/boundaries', severity: 2 }))
})
