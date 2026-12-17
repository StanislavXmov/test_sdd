import ts from 'typescript-eslint'
import security from 'eslint-plugin-security'

export default [
  { ignores: ['**/dist/**', '**/node_modules/**', '**/storybook-static/**'] },
  ...ts.configs.recommended,
  security.configs.recommended,
]
