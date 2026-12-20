// Vite module IDs may have Windows separators, virtual prefixes and query strings.
export function assertProductionModule(id: string) {
  const path = id.split(/[?#]/, 1)[0].replaceAll('\\', '/')
  const segments = path.toLowerCase().split('/')
  const source = segments.lastIndexOf('web')
  const local = segments.slice(source + 1)
  const excluded = ['catalog', 'fixtures', 'test', 'tests', '__tests__', '.storybook']
  if (local.some(part => excluded.includes(part)) ||
      /\.(test|spec|stories|story)\./i.test(path) ||
      /(^|\/)(@storybook|storybook|vitest|@vitest|@testing-library)\//i.test(path)) {
    throw new Error(`Test or preview module in production: ${path}`)
  }
}
