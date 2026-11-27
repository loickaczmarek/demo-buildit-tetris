# project-scaffold

## Status
to-ship

## Branch
test-before-demo

## Worktree path
none

## Goal
Initialiser le projet selon les contraintes techniques de `specs/00-overview.md` §7 : TypeScript, Vite (dev + build), Vitest (tests). Aucun code existant à ce jour ; `.buildit/config.md` attend déjà `npm test`.
Livrables : `package.json` (scripts `dev`, `build`, `test`), `tsconfig.json` strict, config Vite/Vitest, une page `index.html` avec un `<canvas>` vide, et l'arborescence séparant le cœur pur (sans DOM) des couches navigateur (clavier, boucle, rendu, stockage). Aucune règle de jeu dans cette task.

Plan task: `.scratch/plan/task-project-scaffold.md`

## Acceptance Tests
- AT-1: `npm install` puis `npm test` s'exécute et passe (au moins un test de fumée)
- AT-2: `npm run build` produit un build sans erreur TypeScript
- AT-3: `npm run dev` sert une page contenant un `<canvas>`
- AT-4: Le dossier du cœur de jeu n'importe aucune API DOM (vérifiable par la config TS ou un test d'architecture)

## Plan

### Target layout
```
index.html                    # <canvas id="board"> + <script type="module" src="/src/main.ts">
package.json                  # "type": "module", "private": true, scripts dev/build/test/typecheck
package-lock.json             # committed (reproducible installs)
tsconfig.json                 # strict, lib ES2022 + DOM, noEmit, moduleResolution bundler; covers src/ + configs
tsconfig.core.json            # extends tsconfig.json, lib ["ES2022"] ONLY (no DOM), types [], include src/core/**
vite.config.ts                # Vite + Vitest config in one file (test.environment = "node", include src/**/*.test.ts)
src/
  main.ts                     # browser entry: looks up the canvas, no game logic (wiring placeholder)
  core/                       # PURE game core — no DOM, no real time, no global random
    index.ts                  # `export {};` + purity-contract header comment (no game rule, see self-critic)
    architecture.test.ts      # AT-4 architecture test
  input/                      # keyboard -> actions (browser layer) — index.ts placeholder module
  loop/                       # requestAnimationFrame loop (browser layer) — index.ts placeholder
  render/                     # Canvas 2D renderer (browser layer) — index.ts placeholder
  storage/                    # localStorage persistence (browser layer) — index.ts placeholder
  smoke.test.ts               # AT-1 smoke test
```

### Steps (TDD order)
1. **Dependencies** — `npm install -D typescript vite vitest` pinned to latest stable at build time (checked at start: vite 8.4.0, vitest 5.1.2, typescript 7.0.2; Node 22.19 / npm 10.9 available). Verify the Vitest major supports the installed Vite major (peer deps) — `npm install` must not emit ERESOLVE. Commit `package-lock.json`.
2. **Scripts** in `package.json`:
   - `"dev": "vite"`
   - `"typecheck": "tsc --noEmit && tsc --noEmit -p tsconfig.core.json"`
   - `"build": "npm run typecheck && vite build"` (Vite alone does not type-check — required for AT-2)
   - `"test": "vitest run"` (non-watch, matches `.buildit/config.md` and team-practices)
3. **Failing tests first**:
   - `src/smoke.test.ts`: trivial smoke test proving Vitest runs TypeScript (see self-critic: no domain import).
   - `src/core/architecture.test.ts` (AT-4, cites `specs/00-overview.md` §7 "Cœur de jeu pur" — no rule ID exists for it): reads every `.ts` file under `src/core/` (recursive, via `import.meta.glob` raw — see self-critic; exclude `*.test.ts` from the scan) and asserts:
     a. no import whose specifier escapes `src/core/` (`../` resolving outside core) — the core must not depend on browser layers;
     b. no forbidden browser/global identifiers: `document`, `window`, `navigator`, `localStorage`, `sessionStorage`, `requestAnimationFrame`, `HTMLElement`/`HTMLCanvasElement`/`CanvasRenderingContext2D`, `Math.random`, `Date.now`, `performance.now`, `setTimeout`, `setInterval` (word-boundary regex, comments stripped naively is acceptable).
     Include one negative self-check (the scanner flags a sample string containing `document.querySelector`) so the test cannot pass vacuously; also assert that at least one core source file was scanned.
4. **Implementation**: create configs, `index.html`, `src/main.ts`, `src/core/index.ts`, layer placeholder folders.
5. **Type-level guard (AT-4, second barrier)**: `tsconfig.core.json` with `"lib": ["ES2022"]`, `"types": []`, include `src/core/**/*.ts`, exclude `src/core/**/*.test.ts` (tests use `node:fs`). Any DOM usage in core source then fails `npm run typecheck` / `npm run build`. Verify by temporarily adding `document.title` in a core file → typecheck must fail, then revert.
6. **Verification of each AT**:
   - AT-1: `rm -rf node_modules && npm install && npm test` → green.
   - AT-2: `npm run build` → exit 0, `dist/index.html` produced.
   - AT-3: start `npx vite --port 5173 --strictPort` in background, `curl -s http://localhost:5173/ | grep '<canvas'`, then kill the server. (Playwright smoke optional per user's global rules — only if the dev server is confirmed running.)
   - AT-4: architecture test green + typecheck of core green; negative check from step 5.
7. **Stage** all created files (`package.json`, `package-lock.json`, `tsconfig*.json`, `vite.config.ts`, `index.html`, `src/**`) and confirm via `git status --porcelain` that nothing relevant is unstaged/untracked (`dist/` and `node_modules/` already gitignored). Do NOT stage the pre-existing user edits in `.scratch/plan/plan.md` and `.scratch/plan/task-game-loop-and-rendering.md`.

### Self-critic corrections
- **TypeScript 7.0 (native port) risk**: TS 7 may differ in CLI/packaging (binary name, `tsc -p` behaviour, missing JS API used by tooling). Check `npx tsc --version` works after install; if TS 7 breaks `tsc --noEmit -p` or Vite/Vitest config loading, fall back to the latest TypeScript 5.x/6.x stable and record the reason in shared-context "Constraints discovered". Vite/Vitest transpile with esbuild/oxc and do not need `typescript` at runtime, so the risk is limited to the typecheck script.
- **Vite 8 requires Node ≥ 20.19 / 22.12** — Node 22.19 OK. Add `"engines": { "node": ">=22.12" }` to document it (cheap, prevents confusing failures).
- **Vitest config placement**: with Vite 8 / Vitest 5, use `defineConfig` from `vitest/config` in `vite.config.ts` (one file, DRY) — verify against current docs (Context7) before writing, since the `test` key typing changed across majors.
- **Placeholder content in core** (YAGNI / "aucune règle de jeu"): do NOT define board dimensions or piece data here — that belongs to `board-and-pieces`. `src/core/index.ts` exports nothing domain-specific; a minimal `export {}` would make the smoke import meaningless, so the smoke test instead asserts the toolchain itself (e.g. imports `src/core/index.ts` exporting a `CORE_VERSION`-like constant? — rejected as YAGNI). Decision: smoke test = trivial `expect(1 + 1).toBe(2)` style assertion in `src/smoke.test.ts` that proves Vitest runs TS; the architecture test separately guarantees core files are scanned. `src/core/index.ts` holds `export {};` with a header comment describing the purity contract.
  The architecture test's "at least one file scanned" assertion relies on `src/core/index.ts` existing: keep it.
- **Empty layer folders are not tracked by git**: `src/input`, `src/loop`, `src/render`, `src/storage` need a file each. Use a minimal `index.ts` with `export {};` and a one-line comment of the layer's responsibility (no `.gitkeep`, keeps the folders as real TS modules). Do not wire them into `main.ts` (no behaviour yet).
- **`main.ts` must not crash** on the empty page: just `document.querySelector<HTMLCanvasElement>('#board')` with a null check is enough; no rendering (game-loop-and-rendering task owns it). Canvas gets explicit `width`/`height` attributes? — leave sizing to rendering task; a bare `<canvas id="board"></canvas>` satisfies AT-3.
- **Architecture test false positives**: identifiers inside comments (e.g. the purity header comment in `core/index.ts` mentioning `document`) would trip the regex. Strip `//` and `/* */` comments before scanning, or phrase the header comment without forbidden tokens. Do both (strip comments; keep comment wording neutral).
- **`tsconfig.json` scope**: main tsconfig includes `src` and `vite.config.ts`; `vite.config.ts` needs Node types? With `moduleResolution: "bundler"` and Vitest's bundled types it usually type-checks without `@types/node`; the architecture test uses `node:fs` → needs `@types/node`. Add `@types/node` as devDependency and `"types": ["node"]` in the main tsconfig only (never in `tsconfig.core.json`). Alternative to avoid Node types: use `import.meta.glob` with `?raw` (Vite feature) in the architecture test — simpler, no `@types/node`, works under Vitest. Prefer `import.meta.glob('./**/*.ts', { query: '?raw', import: 'default', eager: true })` + `"types": ["vite/client"]` in main tsconfig; fall back to `node:fs` + `@types/node` if glob typing/behaviour is problematic. Verify `import.meta.glob` options against Vite 8 docs.
- **`tsconfig.core.json` must not include test files** (they use `import.meta.glob` / Vitest globals); excluded explicitly.
- **AT-3 verification port collision**: use `--strictPort` on a chosen port and kill the background process afterwards; never leave a dev server running.
- **`npm test` with no test files exits non-zero in Vitest** — irrelevant once smoke test exists, but ensures step ordering (tests exist before first `npm test` run).
- **Build output**: `dist/` is gitignored — verify it is not staged.

## Progress
