import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../apps/api/src/', import.meta.url))
const modules = resolve(root, 'modules')

function feature(path) {
  const [name, ...parts] = relative(modules, path).split(sep)
  if (!name || name === '..') return
  return { name, entry: !parts.length || (parts.length === 1 && /^index(?:\.[jt]s)?$/.test(parts[0])) }
}

export const boundaries = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      internal: 'Use a direct relative import within this feature, bypassing its public index.',
      external: 'Import this feature through @modules/{{name}} only.',
    },
  },
  create(context) {
    const file = context.filename
    const owner = feature(file)
    function check(node) {
      const specifier = node?.value
      if (typeof specifier !== 'string') return
      const local = specifier.startsWith('.')
      const alias = specifier.startsWith('@modules/') || specifier.startsWith('@infrastructure/')
      if (!alias && !local && !isAbsolute(specifier)) return
      const target = alias ? resolve(root, specifier.slice(1)) : resolve(dirname(file), specifier)
      const imported = feature(target)
      if (!imported) return
      if (owner?.name === imported.name) {
        if (!local || imported.entry) context.report({ node, messageId: 'internal' })
      } else if (specifier !== '@modules/' + imported.name) {
        context.report({ node, messageId: 'external', data: imported })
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
