# next-piece-preview

## Status
to-ship

## Branch
test-before-demo

## Worktree path
none

## Goal
Implémente `specs/07-next-piece-preview.md` : zone d'aperçu affichant une seule pièce (NXT-01), en rotation 0 et avec sa couleur (NXT-02), centrée (NXT-03), mise à jour à la même image que le verrouillage (NXT-04), sans jamais refaire le tirage (NXT-05). S'appuie sur la palette et la mise en page définies dans `game-loop-and-rendering` (la page a déjà un emplacement NEXT à droite du canvas).

## Acceptance Tests
- [x] AC-07.1 — Aperçu au démarrage (NXT-01, RNG-03) — Given un générateur qui produit `T, L, ...`, When la partie démarre, Then la pièce active est `T` et l'aperçu affiche `L`
- [x] AC-07.2 — Mise à jour après verrouillage (NXT-04) — Given un générateur qui produit `T, L, Z, ...` et une partie démarrée, When la pièce `T` est verrouillée, Then la pièce active est `L` et l'aperçu affiche `Z`
- [x] AC-07.3 — Promesse tenue (NXT-05) — Given une partie quelconque, When on joue 50 pièces, Then à chaque apparition le type de la nouvelle pièce active est égal au type affiché dans l'aperçu juste avant
- [x] NXT-03 — La pièce est centrée dans la zone quelle que soit sa forme : I, O et 3×3
- [x] Frontend smoke check (Playwright MCP, vrai navigateur) : l'aperçu NEXT affiche une pièce ; après un hard drop (Espace) la pièce qui tombe correspond à celle précédemment affichée dans l'aperçu et l'aperçu est mis à jour ; aucune erreur console

## Plan

### Context (existing code — no core change expected)
- `GameState.next: PieceType` already exists (`src/core/game.ts`). `startGame` draws active then next (RNG-03); `spawnNextPiece` (single spawn path, called by `lockPiece` at LCK-03.3/4) promotes `state.next` to active and draws exactly one new next. NXT-04 / NXT-05 are therefore already satisfied by the core; this feature **pins them with acceptance tests** and adds the **rendering** of `next`.
- Page: `index.html` has `<aside class="next"><h2>NEXT</h2><div id="next"></div></aside>`; `src/style.css` sizes `#next` at 120×120 px with a `#1a2142` border.
- Palette: `PIECE_COLORS`, `BOARD_BACKGROUND` in `src/render/palette.ts` (guideline: reuse them for the preview). `BoardContext` (structural `Pick` of the Canvas 2D API) in `src/render/board-renderer.ts` — reuse it so the preview renderer is testable with the same fake-context pattern (node env, no jsdom).
- shared-context.md: no contracts / constraints / decisions recorded by other branches.

### Step 1 — Core acceptance tests (tests first; expected to pass immediately, which is fine — they pin existing behaviour)
New file `src/core/next-piece.test.ts` (keeps spec-07 tests together, cites rule IDs):
- **AC-07.1 (NXT-01, RNG-03)**: `startGame(sequenceRandom('T', 'L'))` → `active.type === 'T'`, `next === 'L'`.
- **AC-07.2 (NXT-04)**: `startGame(sequenceRandom('T', 'L', 'Z'))`, then `hardDrop(state, random)` (same `random` instance — the lock path through `lockPiece`/`spawnNextPiece`) → `active.type === 'L'`, `next === 'Z'`, and `next` is updated in the **same** returned state as the lock (no intermediate call needed = same frame, since the loop renders right after `update`).
- **AC-07.3 (NXT-05)**: seeded generator `createSeededRandom(<fixed seed>)` wrapped in a counting spy. Loop 50 times: reset the board to `createEmptyBoard()` before each drop (otherwise the stack reaches the top after ~10 hard drops at spawn and SPN-04 ends the game — the spec says "une partie quelconque", not "a game that tops out"), record `promised = state.next`, `state = hardDrop(state, random)`, assert `state.active.type === promised` and `!state.gameOver`. Also assert the spy saw exactly `2 + 50` draws (one per spawn, never a redraw — the literal NXT-05 "le tirage n'est jamais refait"). Additionally assert the 50 promised types are not all identical (guards against a degenerate generator making the test vacuous).
  - Note: resetting `board` via spread keeps the test on the public API; it does not touch `next`/`active`.

### Step 2 — Preview renderer (failing tests first)
New module `src/render/next-preview.ts`, exported from `src/render/index.ts`:
- Constants: `PREVIEW_CELL_SIZE = 24`, `PREVIEW_SIZE = 120` (5 cells of 24 px = the existing 120 px `#next` slot; leaves a margin even around the 4-wide I).
- `renderNextPiece(ctx: BoardContext, type: PieceType): void`:
  1. `fillStyle = BOARD_BACKGROUND`, `fillRect(0, 0, PREVIEW_SIZE, PREVIEW_SIZE)` (clears the previous preview — NXT-01, only one piece ever visible).
  2. Blocks = `pieceBlocks({ type, x: 0, y: 0, rotation: 0 })` (NXT-02 rotation 0; reuses the single block source per guideline — never re-parse `PIECE_SHAPES`).
  3. NXT-03 centring on the **blocks' extent**, not the bounding box (the I's rotation-0 box has empty rows 0, 2, 3; 3×3 pieces have an empty bottom row — centring the box would show them off-centre): `minX/maxX/minY/maxY` over the blocks; `offsetX = (PREVIEW_SIZE - (maxX-minX+1)·cell) / 2 - minX·cell`, same for Y.
  4. `fillStyle = PIECE_COLORS[type]` (NXT-02), one `fillRect(offsetX + x·cell, offsetY + y·cell, cell, cell)` per block.
- Tests `src/render/next-preview.test.ts` (fake `BoardContext` recording fills, as in `board-renderer.test.ts`):
  - NXT-01: first fill is the full background (0,0,120,120,BOARD_BACKGROUND), then exactly 4 fills in `PIECE_COLORS[type]` — for every type (`it.each(PIECE_TYPES)`).
  - NXT-02: each block fill uses the type colour; the drawn pattern matches rotation 0 (checked via exact coordinates below).
  - NXT-03, exact expected coordinates (all integers, cell 24):
    - I → blocks at y=48, x = 12, 36, 60, 84 (extent 96×24, origin (12, 48)).
    - O → (36,36) (60,36) (36,60) (60,60) (extent 48×48).
    - T → (48,36) (24,60) (48,60) (72,60) (extent 72×48, origin (24,36)).
    - Generic property for all 7 types: left margin === right margin and top margin === bottom margin of the drawn blocks' extent.

### Step 3 — Page wiring
- `index.html`: replace `<div id="next"></div>` with `<canvas id="next"></canvas>` (keep the id so the existing CSS applies; `aria-label` stays on the `<aside>`).
- `src/style.css`: `#next` keeps `margin-top` and border; drop the CSS `width/height: 120px` and add `display: block` so the canvas uses its intrinsic size (same "no CSS scaling" rule as `#board`).
- `src/main.ts`: get `#next` as `HTMLCanvasElement`, set `width = height = PREVIEW_SIZE`, get its 2D context (throw if missing, like the board), and in `render` call `renderNextPiece(nextCtx, game.next)` next to `renderBoard`. Because `startGameLoop` calls `render` right after `update` in the same rAF callback, the preview changes on the very frame of the lock (NXT-04).
- Before the game starts the preview stays empty (canvas background colour = default transparent over the page); NXT-01 says "pendant la partie" — acceptable. Optional: no pre-start draw (YAGNI).
- `main.ts` remains pure wiring (no unit test; covered by the Playwright smoke check).

### Step 4 — Verification
- `npm test` (all suites incl. `architecture.test.ts`) and `npm run build` (typecheck incl. `tsconfig.core.json` + Vite build).
- Playwright MCP smoke (orchestrator authorised running non-interactively — start `npm run dev` in the background and read the real URL from its output, default http://localhost:5173/):
  1. Click "Démarrer". Read the `#next` canvas pixels (`getImageData`) → find the palette colour present (= previewed type). Assert exactly one non-background colour is present.
  2. Press `Space` (hard drop). Within the next frame(s), read the `#board` canvas top rows (y 0–2, spawn area) → the falling piece's colour must equal the previously previewed colour; read `#next` again → a palette colour is present (may equal the previous one if the same type is drawn twice in a row — 1/7 chance; if so repeat the drop once more to observe a change, and do not treat equality as a failure).
  3. `browser_console_messages` → no errors. Then stop the dev server, close the browser, delete `.playwright-mcp/` if created. Any screenshot goes under `.scratch/` and is **not** staged.

### Step 5 — Guidelines / staging
- At ship time (not now): team-practices "Source layout" can mention `src/render/next-preview.ts` (`renderNextPiece`, centring on block extent).
- Before `to-validate`: stage every modified/created file outside `.scratch/` (`src/core/next-piece.test.ts`, `src/render/next-preview.ts`, `src/render/next-preview.test.ts`, `src/render/index.ts`, `src/main.ts`, `index.html`, `src/style.css`), never `.claude/settings.local.json` nor `.scratch/game-loop-and-rendering-smoke.png`; leave the user's `.scratch/plan/` edits untouched.

### Self-critique (applied above)
- **Assumption "core needs changes"** — wrong: `next`, RNG-03 and the single spawn path already exist. Plan reframed: core tests pin behaviour; only rendering is new. Tests passing on first run is expected for Step 1 and must be stated in the build log (not a TDD violation: no production code is written for them). Step 2 tests must fail first (module absent).
- **Centring ambiguity (NXT-03)** — centring the PCE-02 bounding box would put the I one row high and 3×3 pieces half a cell high. Decided: centre the blocks' extent; covered by the explicit I / O / T coordinates and a generic symmetric-margin property for all 7 types.
- **AC-07.3 vacuity / game over** — 50 hard drops at spawn would top out; resetting the board each iteration keeps the game alive without bypassing the spawn path. Draw-count assertion makes "jamais refait" checkable; a diversity check prevents a constant generator from passing trivially.
- **Cell size** — 30 px cells would make the I fill the full 120 px slot edge to edge; 24 px gives integer, symmetric offsets for every shape (extents 96/72/48 → margins 12/24/36).
- **Stale pixels** — the renderer must clear the whole preview each call, otherwise the previous piece remains visible (NXT-01 violation). Tested by "first fill = full background".
- **NXT-04 "same frame"** — guaranteed structurally (loop calls render right after update; lock and new next are one pure state transition). Tested at core level (AC-07.2: one call) and observed in the Playwright check; no extra loop test needed.
- **Playwright flakiness** — random types: compare colours rather than expecting a specific type; handle the 1/7 same-type case; the board spawn area check must ignore locked pieces at the bottom (read only rows 0–2).
- **Architecture guard** — the new render module lives outside `src/core/`; it imports from `../core` barrel only (`pieceBlocks`, `PieceType`), so `architecture.test.ts` and `tsconfig.core.json` are unaffected.

## Progress

## Ship
- Readiness: OK to ship — no other IN_PROGRESS branch in Merge readiness, no API/constraint/decision entries in shared-context.
- shared-context: removed the `test-before-demo` Merge readiness row; nothing to migrate.
- Guideline: `team-practices.md` Source layout now documents `src/render/next-preview.ts` (`renderNextPiece`, block-extent centring, own `#next` canvas).

## Retro
- What slowed the loop: little — the core already carried `next` / single spawn path, so only rendering was new; the self-critique caught the bounding-box vs block-extent centring trap before coding.
- Would a configuration have prevented it: no slowdown requiring a new rule; the preview's layout is now documented in team-practices for later features.
- Plan precision: sufficient — exact expected coordinates (I/O/T) made the renderer tests unambiguous.
