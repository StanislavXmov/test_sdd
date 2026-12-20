import { resolve } from 'node:path'
import { expect, test } from 'vitest'
import tsconfig from '../../tsconfig.json?raw'
import { webAliases } from '../../web-aliases'
import { assertProductionModule } from '../../production-isolation'

test('TypeScript paths match the Vite, Storybook and Vitest alias map', () => {
  const root = resolve(import.meta.dirname, '../..')
  const config = JSON.parse(tsconfig)
  const paths = Object.entries<string[]>(config.compilerOptions.paths)
  expect(Object.fromEntries(paths.map(([alias, [target]]) => [
    alias.replace(/\/\*$/, ''), resolve(root, target.replace(/\/\*$/, '')),
  ]))).toEqual(webAliases)
})

test.each([
  'C:\\repo\\apps\\web\\src\\shared\\ui\\field.test.tsx',
  '/repo/apps/web/src/features/health/api/readiness.spec.ts?raw',
  '/repo/apps/web/src/features/activation/ui/form.stories.tsx',
  '/repo/apps/web/src/catalog/example.ts',
  '/repo/apps/web/test/integration/routes.tsx',
  '/repo/apps/web/src/features/activation/__tests__/setup.ts',
  '/repo/apps/web/src/fixtures/accounts.ts',
  '/repo/apps/web/.storybook/preview.ts',
  '/repo/node_modules/@storybook/react/index.js',
  '/repo/node_modules/@testing-library/react/dist/index.js',
  '/repo/node_modules/vitest/dist/index.js',
])('production rejects %s', id => {
  expect(() => assertProductionModule(id)).toThrow('Test or preview module in production')
})

test.each([
  'C:\\test\\apps\\web\\src\\features\\activation\\ui\\password-form.tsx',
  '/repo/apps/web/src/routeTree.gen.ts',
  '/repo/apps/web/src/shared/ui/field.tsx?import',
  '/repo/node_modules/@tanstack/react-router/dist/esm/index.js',
])('production allows %s', id => {
  expect(() => assertProductionModule(id)).not.toThrow()
})
