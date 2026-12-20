import ts from 'typescript-eslint'
import security from 'eslint-plugin-security'
import { boundaries } from './scripts/api-boundaries.mjs'
import { webBoundaries } from './scripts/web-boundaries.mjs'

export default [
  { ignores: ['**/dist/**', '**/node_modules/**', '**/storybook-static/**', 'apps/web/src/routeTree.gen.ts'] },
  ...ts.configs.recommended,
  security.configs.recommended,
  {
    files: ['apps/web/{src,test}/**/*.{ts,tsx,js,jsx,mts,mjs,cts,cjs}'],
    plugins: { web: { rules: { boundaries: webBoundaries } } },
    rules: { 'web/boundaries': 'error' },
  },
  {
    files: ['apps/api/src/**/*.ts', 'apps/api/test/**/*.{ts,mjs}'],
    plugins: { api: { rules: { boundaries } } },
    rules: { 'api/boundaries': 'error' },
  },
]
