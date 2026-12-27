import ts from 'typescript'
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { resolve, relative, sep } from 'node:path'

const layers = new Map([
  ['domain', []], ['actors', ['domain']], ['agreements', ['domain']],
  ['scenarios', ['domain']], ['interface', ['domain']],
  ['simulation', ['domain', 'actors', 'agreements']],
  ['main.tsx', ['domain', 'actors', 'agreements', 'scenarios', 'simulation', 'interface']],
])

export function boundary(from, to) {
  const a = from.split('/')[0], b = to.split('/')[0]
  if (!layers.has(a) || (a !== b && !layers.get(a).includes(b)))
    throw Error('Verboden richting: ' + from + ' → ' + to)
}

function inventory(root, dir = root, files = new Set()) {
  if (lstatSync(dir).isSymbolicLink()) throw Error('Symlink: ' + dir)
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = resolve(dir, entry.name)
    if (entry.isDirectory()) inventory(root, file, files)
    else if (!entry.isFile() || !/(\.tsx?|\.css|^\.gitkeep)$/.test(entry.name))
      throw Error('Onbekende bron: ' + file)
    else if (/\.tsx?$/.test(file)) files.add(relative(root, file).split(sep).join('/'))
  }
  return files
}

export function inspect(folder = 'src', proposed = []) {
  const root = resolve(folder)
  const files = inventory(root)
  if (!files.size) throw Error('Lege bronselectie')
  const graph = new Map()
  const edges = file => {
    if (!graph.has(file)) graph.set(file, new Set())
    return graph.get(file)
  }
  for (const [from, to] of proposed) {
    boundary(from, to)
    edges(from).add(to)
  }
  for (const file of files) {
    boundary(file, file)
    const path = resolve(root, file)
    const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest)
    if (source.parseDiagnostics.length) throw Error('Syntaxfout: ' + file)
    const ui = file === 'main.tsx' || file.startsWith('interface/')
    function link(node, onlyTypes) {
      if (!node || !ts.isStringLiteralLike(node)) throw Error('Berekende import: ' + file)
      const spec = node.text
      if (ui && ['react', 'react-dom/client'].includes(spec)) return
      if (!/^\.\.?\//.test(spec)) throw Error('Niet toegestaan importpad: ' + spec)
      if (ui && spec.endsWith('.css')) {
        const css = resolve(root, file, '..', spec)
        if (!css.startsWith(root + sep) || !lstatSync(css).isFile()) throw Error('CSS: ' + spec)
        return
      }
      const result = ts.resolveModuleName(spec, path, {
        moduleResolution: ts.ModuleResolutionKind.Bundler
      }, ts.sys).resolvedModule
      const target = result && relative(root, result.resolvedFileName).split(sep).join('/')
      if (!files.has(target)) throw Error('Onopgeloste import: ' + file + ' → ' + spec)
      boundary(file, target)
      if (!onlyTypes) edges(file).add(target)
    }
    function visit(node) {
      if (ts.isImportDeclaration(node)) link(node.moduleSpecifier, node.importClause?.isTypeOnly)
      if (ts.isExportDeclaration(node) && node.moduleSpecifier) link(node.moduleSpecifier, node.isTypeOnly)
      if (ts.isImportTypeNode(node)) link(node.argument.literal, true)
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword)
        link(node.arguments[0], false)
      if (ts.isImportEqualsDeclaration(node) || ts.isMetaProperty(node) ||
          (ts.isIdentifier(node) && node.text === 'require'))
        throw Error('Onondersteunde laadroute: ' + file)
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
  const done = new Set(), stack = []
  function walk(file) {
    if (done.has(file)) return
    const index = stack.indexOf(file)
    if (index >= 0) throw Error('Importcyclus: ' + [...stack.slice(index), file].join(' → '))
    stack.push(file)
    for (const target of graph.get(file) ?? []) walk(target)
    stack.pop()
    done.add(file)
  }
  for (const file of graph.keys()) walk(file)
  return files.size
}

if (import.meta.main) console.log('Architectuur OK, aantal bestanden:', inspect())
