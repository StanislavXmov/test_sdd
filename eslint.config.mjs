import ts from 'typescript-eslint'
import security from 'eslint-plugin-security'
import { boundaries } from './scripts/api-boundaries.mjs'

export default [
  { ignores: ['**/dist/**', '**/node_modules/**', '**/storybook-static/**'] },
  ...ts.configs.recommended,
  security.configs.recommended,
  {
    files: ['apps/api/src/**/*.ts', 'apps/api/test/**/*.{ts,mjs}'],
    plugins: { api: { rules: { boundaries } } },
    rules: { 'api/boundaries': 'error' },
  },
]
