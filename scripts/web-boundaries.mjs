import { dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../apps/web/src/', import.meta.url))
const layers = ['app', 'routes', 'features', 'shared']

// Windows can load the same source through differently cased paths.
const canonical = name => sep === '\\' ? name?.toLowerCase() : name
const extensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mts', '.mjs', '.cts', '.cjs'])
const appEntries = new Set(['main', canonical('routeTree.gen')])

function moduleName(filename) {
  const name = canonical(filename)
  const extension = extname(name)
  return extensions.has(extension) ? name.slice(0, -extension.length) : name
}

function moduleLocation(file) {
  const [directory, child, ...rest] = relative(root, file).split(sep)
  const folder = canonical(directory)
  // Both entry points compose the application, even though they live at src/.
  const layer = !child && appEntries.has(moduleName(directory)) ? 'app' : folder
  const rank = layers.indexOf(layer)
  if (rank < 0) return
  const barrel = !child || (!rest.length && moduleName(child) === 'index')
  const entry = !rest.length || (rest.length === 1 && moduleName(rest[0]) === 'index')
  return { layer, rank, feature: layer === 'features' ? child : undefined, barrel, entry }
}

function resolveImport(file, specifier) {
  // Vite suffixes such as ?raw must not change module ownership.
  const path = specifier.split(/[?#]/, 1)[0].replaceAll('\\', '/')
  if (/^@(app|features|shared)(\/|$)/.test(path)) return resolve(root, path.slice(1))
  if (path.startsWith('/src/')) return resolve(root, path.slice(5))
  if (path.startsWith('.') || isAbsolute(path)) return resolve(dirname(file), path)
}

export const webBoundaries = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      reverse: 'The {{from}} layer cannot depend on {{to}}.',
      cross: 'Compose separate features in routes or app.',
      internal: 'Use a relative path to a file inside this feature.',
      external: 'Use the public entry @features/{{name}}.',
      shared: 'Import shared modules directly, for example @shared/ui/button.',
    },
  },
  create(context) {
    const owner = moduleLocation(context.filename)
    function check(node) {
      const source = node?.type === 'TemplateLiteral' && !node.expressions.length
        ? node.quasis[0].value.cooked
        : node?.value
      if (typeof source !== 'string') return
      const file = resolveImport(context.filename, source)
      const target = file && moduleLocation(file)
      if (!target) return

      if (owner && owner.rank > target.rank) {
        context.report({ node, messageId: 'reverse', data: { from: owner.layer, to: target.layer } })
      } else if (target.layer === 'features') {
        if (owner?.feature && canonical(owner.feature) !== canonical(target.feature)) {
          context.report({ node, messageId: 'cross' })
        } else if (owner?.feature) {
          if (!source.startsWith('.') || target.entry) context.report({ node, messageId: 'internal' })
        } else if (target.barrel || source !== '@features/' + target.feature) {
          context.report({ node, messageId: 'external', data: { name: target.feature ?? '<name>' } })
        }
      } else if (target.layer === 'shared' && target.barrel) {
        context.report({ node, messageId: 'shared' })
      }
    }

    return {
      ImportDeclaration: node => check(node.source),
      ExportNamedDeclaration: node => check(node.source),
      ExportAllDeclaration: node => check(node.source),
      ImportExpression: node => check(node.source),
      TSImportType: node => check(node.source ?? node.argument?.literal),
      TSExternalModuleReference: node => check(node.expression),
      'CallExpression[callee.name="require"]': node => check(node.arguments[0]),
    }
  },
}
