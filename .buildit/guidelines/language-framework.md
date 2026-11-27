# Language & Framework

> Reference: `specs/00-overview.md` §6 (NFR) and §7 (technical constraints) — merged below

## Stack
- Framework: none for the board — Canvas 2D rendering; side screens (home, top 10, initials entry) in plain DOM
- Language: TypeScript
- Tooling: Vite (dev server and build), Vitest (tests)
- Versions (pinned in `package.json`): TypeScript ^7.0.2 (native port), Vite ^8.4.0, Vitest ^5.1.2 — peer-compatible (no ERESOLVE); `package-lock.json` is committed
- Node >= 22.12 required by Vite 8 (declared in `package.json` `engines`)
- Scripts: `dev` = `vite`; `typecheck` = `tsc --noEmit && tsc --noEmit -p tsconfig.core.json`; `build` = `npm run typecheck && vite build` (Vite alone does not type-check); `test` = `vitest run`
- Runtime: browser only (latest Chrome, Firefox, Edge, Safari on desktop) — no backend
- Project type: single-player browser game (Blockfall), keyboard-only

## Preferred patterns
- **Single Vite/Vitest config**: `vite.config.ts` uses `defineConfig` from `vitest/config`; tests are `src/**/*.test.ts`, environment `node` (no DOM environment needed for core tests)
- **Pure game core**: game logic as functions `state + action → new state`, with no access to the DOM, real time or global randomness
- **Injectable randomness**: piece generation takes a random generator supplied from outside (deterministic tests)
- **Injectable time**: gravity and key repeat (DAS / ARR) receive elapsed time as a parameter
- **Thin layers around the core**: keyboard → actions, `requestAnimationFrame` loop, Canvas renderer, `localStorage` storage
- Input events are queued and all applied, in order, at the next frame (NFR-01, NFR-02)
- Key repeat is driven by the game's DAS / ARR, ignoring OS auto-repeat events (NFR-03)
- Gravity depends on elapsed time, not frame count (NFR-04); per-frame delta capped at 100 ms (NFR-06)
- Prevent default behaviour of arrows and Space during play (NFR-07)

## Patterns to avoid
- `setInterval` / `setTimeout` for the render loop (NFR-05)
- A component framework re-rendering the grid every frame (NFR-08)
- `Math.random`, `Date.now`, `performance.now`, DOM or `localStorage` access inside the game core
- Features excluded by the spec: pause, hold, ghost piece, wall kicks, lock delay, T-spin, combos, touch, sound, multiplayer

## Known behaviours / constraints
- Board: 10 columns × 20 rows; 7 piece types `I O T S Z J L`, uniform random draw
- **Config value rule** (`.buildit/config.md`): a heading's value is the first non-empty, non-comment line after the heading, read only within that heading (stop at the next heading); a line starting with `#` is never a value
- TypeScript 7.0 (native port) works with `tsc --noEmit -p <config>`
- `npx vite` spawns a child process: to stop a background dev server, kill the process listening on the port, not just the `npx` PID
- Frontend smoke tests (Playwright MCP) run against the Vite dev server (default port 5173, read the real URL from `npm run dev` output); `index.html` keeps `<link rel="icon" href="data:,">` so the default `/favicon.ico` 404 does not show as a console error; style is imported from `main.ts` (`import './style.css'`), not via `<link>`
- The Playwright smoke checks what is rendered, not only `textContent`. For DOM screens (home, top 10, game over), take a screenshot, or read `innerText` and the computed style of anything that depends on CSS (`list-style-type` on `<ol>`/`<ul>`, `display` for `[hidden]`). Browser defaults such as the `<ol>` decimal marker never appear in `textContent`.
