import { ESLint } from 'eslint'
import { beforeAll, expect, test } from 'vitest'

// Exercise the workspace config so a missing file glob or plugin fails the suite.
const eslint = new ESLint()
const route = 'src/routes/activate.lazy.tsx'
const page = 'src/features/activation/ui/activation-page.tsx'
const field = 'src/shared/ui/field.tsx'

// Load the workspace config and TypeScript plugin outside the first import case.
beforeAll(async () => {
  const config = await eslint.calculateConfigForFile('apps/web/' + page)
  expect(config?.rules?.['web/boundaries']?.[0]).toBe(2)
}, 30_000)

async function lint(file, source) {
  const [result] = await eslint.lintText(source, { filePath: 'apps/web/' + file })
  return result.messages
}

test.each([
  ['src/main.tsx', "import('@app/providers')"],
  ['src/app/router.ts', "import '../routeTree.gen'"],
  ['src/app/providers.tsx', "import '@shared/activation-link'"],
  [route, "export { ActivationPage } from '@features/activation'"],
  [route, "import('@features/health')"],
  ['src/features/activation/index.ts', "export { ActivationPage } from './ui/activation-page'"],
  [page, "import '../model/use-activation'"],
  [page, "import '@shared/ui/field'"],
  [page, "import '@rooms/contracts'"],
  [field, "import './button'"],
  ['src/catalog/grid.stories.tsx', "import '../theme.css?raw'"],
  ['test/integration/router.test.tsx', "import '@features/health'"],
])('allows %s → %s', async (file, source) => {
  expect(await lint(file, source)).toEqual([])
})

test.each([
  [route, "import '@app/router'", 'reverse'],
  [page, "export * from '../../../routes/index'", 'reverse'],
  [page, "import '../../../routeTree.gen'", 'reverse'],
  [page, "import '../../../routeTree.gen.ts'", 'reverse'],
  [field, "import '../../main.tsx'", 'reverse'],
  [field, "import '../../main'", 'reverse'],
  [field, "import '@features/activation'", 'reverse'],
  [field, "import '@shared/../app/router'", 'reverse'],
  [page, "import '@features/health'", 'cross'],
  [page, "export * from '../../health/ui/health-page'", 'cross'],
  [page, "export type T = import('@features/health').Status", 'cross'],
  [page, "import('@features/activation/ui/other')", 'internal'],
  [page, "import '../index.ts'", 'internal'],
  [page, "import '../index'", 'internal'],
  [route, "import '@features/activation/index'", 'external'],
  [route, "import '../features/activation'", 'external'],
  [route, "export { secret } from '../features/activation/model/state'", 'external'],
  [route, "export * from '@features/activation/ui/activation-page'", 'external'],
  [route, "export type { T } from '@features/activation/model/types'", 'external'],
  [route, "import(`/src/features/activation/ui/activation-page`)", 'external'],
  [route, "import '@features/activation/model/state?raw'", 'external'],
  [route, "import '@shared/index'", 'shared'],
  ['test/integration/router.test.tsx', "import '../../src/features/health/ui/health-page'", 'external'],
])('rejects %s → %s (%s)', async (file, source, messageId) => {
  expect(await lint(file, source)).toContainEqual(expect.objectContaining({
    ruleId: 'web/boundaries', severity: 2, messageId,
  }))
})
