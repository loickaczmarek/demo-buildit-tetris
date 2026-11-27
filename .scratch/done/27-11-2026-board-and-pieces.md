# board-and-pieces

## Status
to-ship

## Branch
test-before-demo

## Worktree path
none

## Goal
Implémente `specs/01-board-and-pieces.md` dans le cœur pur (`src/core/`) : puits 10×20 (BRD-01..03), les 7 pièces et leurs boîtes englobantes (PCE-01..03), positions d'apparition (SPN-01..04), tirage uniforme avec générateur injectable (RNG-01..03).
Note : AC-01.5 suppose un verrouillage (task `gravity-drops-and-lock`) ; ici il est couvert via la fonction « faire apparaître la pièce suivante », puis revérifié bout en bout dans la task 4.

Plan task: `.scratch/plan/task-board-and-pieces.md`

## Acceptance Tests
Details (Given/When/Then) in `specs/01-board-and-pieces.md` §Critères d'acceptation.
- AC-01.1 — Puits vide au démarrage (BRD-01, BRD-03): a new game's board is 10 × 20 and every cell is empty
- AC-01.2 — Apparition d'une pièce T (PCE-02, SPN-01, SPN-02): empty board, generator draws `T` → blocks at `(4,0) (3,1) (4,1) (5,1)`
- AC-01.3 — Apparition d'une pièce I (SPN-01, SPN-03): empty board, generator draws `I` → blocks at `(3,0) (4,0) (5,0) (6,0)`
- AC-01.4 — Apparition d'une pièce O (SPN-01): empty board, generator draws `O` → blocks at `(4,0) (5,0) (4,1) (5,1)`
- AC-01.5 — Tirage déterministe (RNG-02, RNG-03): injected generator yields `L, S, I` → after start, active `L` / next `S`; after spawning the next piece (stand-in for the lock, task 4), active `S` / next `I`
- AC-01.6 — Distribution uniforme (RNG-01): default generator with a fixed seed, 7 000 draws → each type appears between 850 and 1 150 times

## Plan

### Scope
In: board model, piece shapes (rotation 0 only), spawn, draw, game start, "spawn next piece" with the SPN-04 overlap → game-over flag.
Out (other tasks): rotation states 1–3 and movement (task movement-rotation), lock / gravity (task gravity-drops-and-lock), colours PCE-03 (palette in `game-loop-and-rendering`: "défini par la charte graphique" → not a core concern; the core only stores the piece type in occupied cells, BRD-02), game-over screen / restart (GAM-*).

### Files (all in `src/core/`, kebab-case, co-located tests)
1. `board.ts`
   - `BOARD_WIDTH = 10`, `BOARD_HEIGHT = 20`
   - `type Cell = PieceType | null` (null = empty; occupied cell remembers its type, BRD-02)
   - `type Board = readonly (readonly Cell[])[]`, indexed `board[y][x]` (row-major, matches the spec grid notation one string per row)
   - `createEmptyBoard(): Board`
2. `pieces.ts`
   - `type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L'`; `PIECE_TYPES: readonly PieceType[]` in spec order `I O T S Z J L` (PCE-01) — this order is the draw-index mapping
   - `PIECE_SHAPES: Record<PieceType, readonly string[]>` — rotation-0 bounding boxes written in the spec notation (`'.X.'`, `'XXX'`, …), single authoritative source for PCE-02
   - `type Position = { readonly x: number; readonly y: number }`
   - `type ActivePiece = { readonly type: PieceType; readonly x: number; readonly y: number }` — no `rotation` field yet (YAGNI: only rotation 0 exists until the movement task adds it; SPN-02 is satisfied by using the rotation-0 shape)
   - `pieceBlocks(piece: ActivePiece): Position[]` — absolute coordinates of the 4 blocks (bounding-box offset + `X` cells), ordered row by row then column (matches AC listing order)
3. `random.ts`
   - `type RandomGenerator = () => number` returning a float in `[0, 1)` (same contract as `Math.random`, injected by the caller — RNG-02)
   - `drawPiece(random: RandomGenerator): PieceType` = `PIECE_TYPES[Math.floor(random() * 7)]`, index clamped to `[0, 6]` to stay safe if a generator returns exactly 1 (RNG-01)
   - `createSeededRandom(seed: number): RandomGenerator` — the default generator: mulberry32 (32-bit, uniform, a few lines, pure; uses `Math.imul` which is allowed — only `Math.random` is forbidden). The browser layer will seed it later (e.g. from the clock), outside the core.
4. `game.ts`
   - `type GameState = { readonly board: Board; readonly active: ActivePiece; readonly next: PieceType; readonly gameOver: boolean }`
   - `SPAWN_POSITIONS` derived per type: `I` → `(3,-1)`, `O` → `(4,0)`, others → `(3,0)` (SPN-01); `spawnPiece(type): ActivePiece`
   - `collides(board, piece): boolean` — glossary definition: a block outside the board or on an occupied cell (SPN-03: only blocks count, never the empty bounding-box cells). Reused by later tasks (movement, lock).
   - `startGame(random): GameState` — empty board, draws 2 pieces: 1st → active (spawned), 2nd → next (RNG-03), `gameOver: false`
   - `spawnNextPiece(state, random): GameState` — active = `spawnPiece(state.next)`, next = `drawPiece(random)`; if the new active piece collides → `gameOver: true`, board unchanged (SPN-04, GAM-04). Pure: returns a new state, never mutates the input.
5. `index.ts` — keep the purity-contract header; re-export the public API from the 4 modules (architecture test requires `./index.ts` to stay).

### Randomness design decision
The generator is **passed as an argument** (`startGame(random)`, `spawnNextPiece(state, random)`), not stored in `GameState`: a stateful closure inside the state would make the state non-serialisable and hide a side effect. The caller (loop layer) owns the generator instance. Record this in shared-context "Decisions & Conventions" during build.

### Test support
- `src/core/test-helpers.ts`: `sequenceRandom(...types: PieceType[]): RandomGenerator` returning `(PIECE_TYPES.indexOf(t) + 0.5) / 7` for each type in turn, then throwing if exhausted (makes over-drawing visible in tests). Pure → passes the architecture scan; reused by tasks 4 and 8 (AC-08.3). Excluded from nothing: it is type-checked by `tsconfig.core.json` like other core files (acceptable, it has no DOM).

### TDD order (failing test first each time, cite rule IDs in `describe`/`it`)
1. `board.test.ts` — AC-01.1 (BRD-01, BRD-03): 20 rows × 10 columns, all `null`; plus BRD-02 type-level only (no behaviour yet, no test beyond the type).
2. `pieces.test.ts` — PCE-01: 7 distinct types in order `I O T S Z J L`, each shape has exactly 4 `X`; PCE-02: each shape is square with the expected size (I 4, O 2, others 3) and matches the spec drawings; `pieceBlocks` with an offset (including negative `y`).
3. `random.test.ts` — `drawPiece` maps `0 → I`, `0.999… → L`, `1 → L` (clamp); AC-01.6 (RNG-01): `createSeededRandom(42)`, 7 000 draws, each count in `[850, 1150]`; same seed → same sequence (RNG-02); all values in `[0,1)`.
4. `game.test.ts` — AC-01.2/01.3/01.4 via `startGame(sequenceRandom('T', <any>))` then `pieceBlocks(state.active)` (sorted comparison to be order-independent); SPN-01 for S, Z, J, L at `x = 3, y = 0`; AC-01.5 (RNG-02, RNG-03) start + `spawnNextPiece`; SPN-03 `collides` ignores empty bounding-box cells outside the board (I at `y = -1` does not collide); SPN-04 board with `(4,1)` occupied + next `T` → `gameOver: true` and board cell `(4,1)` unchanged; immutability (input state unchanged after `spawnNextPiece`).
5. `npm test` + `npm run typecheck` green (core purity barriers included).

### Self-critique (corrections applied above)
- **AC-01.5 "pièce verrouillée"** — no lock exists yet. Covered by `spawnNextPiece`, which the lock (task 4) must call; noted so task 4 re-checks end to end. Risk: task 4 may want lock + clear + spawn in one function — `spawnNextPiece` stays a building block, no conflict.
- **AC-01.2–01.4 "générateur qui tire X"** — the generator yields floats, not types: hence `sequenceRandom` helper mapping types to the mid-point of their 1/7 interval (robust to float rounding at boundaries).
- **Block order** — the spec lists blocks in reading order; tests compare sorted lists to avoid coupling to iteration order.
- **Index 7 edge case** — a generator returning exactly 1 (contract violation but cheap to guard) would give `undefined`; clamp added and tested. A constant generator always yields the same type: allowed by the spec (Cas limites), no error.
- **AC-01.6 statistical flakiness** — fixed seed makes it deterministic; expected 1000 ± ~29 (σ), bounds at ±150 ≈ 5σ, so any decent PRNG passes; verify actual counts once during build.
- **`noUncheckedIndexedAccess`** — confirmed enabled in `tsconfig.json`: array indexing (`PIECE_TYPES[i]`, `board[y][x]`) returns `T | undefined` and needs explicit handling (non-null via clamp + guard, not `!` scattered).
- **Architecture scan** — `test-helpers.ts` is not a `*.test.ts` file so it is scanned: must not use `Math.random` etc. (it doesn't). Do not write `Math.random` even in comments-free strings of core sources.
- **Scope creep** — no rotation field, no colours, no movement: deferred to their tasks (YAGNI). `collides` is the one forward-looking function, justified because SPN-04 needs it now.
- **PCE-03** — explicitly delegated to the rendering task palette; mention it in Progress/validate so the AC mapping is not seen as missing.

## Progress
