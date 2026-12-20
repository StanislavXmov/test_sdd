import { fileURLToPath } from 'node:url'

// Storybook inherits the web Vite config. Vitest runs from the workspace root.
export const webAliases = {
  '@app': fileURLToPath(new URL('./src/app', import.meta.url)),
  '@features': fileURLToPath(new URL('./src/features', import.meta.url)),
  '@shared': fileURLToPath(new URL('./src/shared', import.meta.url)),
}
