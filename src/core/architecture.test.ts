import { describe, expect, it } from 'vitest'

// AT-4 (project-scaffold) — specs/00-overview.md §7 "Cœur de jeu pur":
// the game core must not reach the DOM, real time, global randomness,
// storage, nor any browser layer outside src/core/.

const FORBIDDEN_IDENTIFIERS = [
  'document',
  'window',
  'navigator',
  'localStorage',
  'sessionStorage',
  'requestAnimationFrame',
  'HTMLElement',
  'HTMLCanvasElement',
  'CanvasRenderingContext2D',
  'Math\\.random',
  'Date\\.now',
  'performance\\.now',
  'setTimeout',
  'setInterval',
]

const FORBIDDEN_PATTERN = new RegExp(`\\b(?:${FORBIDDEN_IDENTIFIERS.join('|')})\\b`, 'g')

// Imports leaving src/core/ go up one level from a core file's directory.
// Core files may live in subfolders, so the depth of the file decides how
// many "../" segments are allowed.
// Matches `from '...'`, side-effect `import '...'` and dynamic `import('...')`.
const IMPORT_SPECIFIER = /\b(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
}

function findForbiddenIdentifiers(source: string): string[] {
  return stripComments(source).match(FORBIDDEN_PATTERN) ?? []
}

function findEscapingImports(path: string, source: string): string[] {
  const depth = path.split('/').length - 2 // './a.ts' -> 0, './sub/a.ts' -> 1
  const escaping: string[] = []
  for (const [, specifier = ''] of stripComments(source).matchAll(IMPORT_SPECIFIER)) {
    if (!specifier.startsWith('.')) {
      escaping.push(specifier) // bare or absolute specifiers are not core files
      continue
    }
    const ups = specifier.split('/').filter((segment) => segment === '..').length
    if (ups > depth) escaping.push(specifier)
  }
  return escaping
}

const coreSources = Object.entries(
  import.meta.glob<string>(['./**/*.ts', '!./**/*.test.ts'], {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
)

describe('game core purity (specs/00-overview.md §7)', () => {
  it('scans at least one core source file', () => {
    expect(coreSources.map(([path]) => path)).toContain('./index.ts')
  })

  it('detects forbidden browser APIs (scanner self-check)', () => {
    expect(findForbiddenIdentifiers("const el = document.querySelector('#board')")).toEqual(['document'])
    expect(findForbiddenIdentifiers('const roll = Math.random()')).toEqual(['Math.random'])
    expect(findForbiddenIdentifiers('// document in a comment is fine')).toEqual([])
  })

  it('detects imports escaping the core (scanner self-check)', () => {
    expect(findEscapingImports('./index.ts', "import { render } from '../render'")).toEqual(['../render'])
    expect(findEscapingImports('./sub/a.ts', "import { b } from '../b'")).toEqual([])
    expect(findEscapingImports('./index.ts', "import '../storage'")).toEqual(['../storage'])
    expect(findEscapingImports('./index.ts', "const m = import('../loop')")).toEqual(['../loop'])
  })

  it.each(coreSources)('%s uses no DOM, real time, global random or storage', (_path, source) => {
    expect(findForbiddenIdentifiers(source)).toEqual([])
  })

  it.each(coreSources)('%s imports nothing outside src/core/', (path, source) => {
    expect(findEscapingImports(path, source)).toEqual([])
  })
})
