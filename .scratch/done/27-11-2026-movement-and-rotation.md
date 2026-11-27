# movement-and-rotation

## Status
to-ship

## Branch
test-before-demo

## Worktree path
none

## Goal
Implémente `specs/02-movement-rotation.md` : validité de position (COL-01, COL-02), actions gauche/droite (MOV-01..03), rotations horaire/anti-horaire sur place sans wall kick (ROT-01..07). Actions pures `état + action → nouvel état` ; le clavier est hors périmètre (task `keyboard-input`).

## Acceptance Tests
(Given/When/Then details in `specs/02-movement-rotation.md` §Critères d'acceptation — each test cites its AC and rule IDs.)
- AC-02.1 — Déplacement à gauche (MOV-01) — T at spawn, empty board, left → blocks `(3,0) (2,1) (3,1) (4,1)`
- AC-02.2 — Mur gauche (COL-01, COL-02) — T with a block in column 0, left → piece unchanged
- AC-02.3 — Blocage par une cellule occupée (COL-02) — O in columns 4–5, `(6,1)` occupied, right → piece unchanged
- AC-02.4 — Rotation horaire du T (ROT-01, ROT-03) — T state 0, box at `(3,1)`, clockwise → shape `.X. / .XX / .X.`, box still at `(3,1)`
- AC-02.5 — Rotation anti-horaire du T (ROT-02) — same T, counter-clockwise → shape `.X. / XX. / .X.`
- AC-02.6 — Rotation refusée (ROT-04, COL-02) — vertical I against left wall (blocks in column 0, box `x = -2`), rotation → position and orientation unchanged
- AC-02.7 — Cycle complet (ROT-06) — any piece, empty board, low enough; 4 clockwise rotations → identical shape and position
- AC-02.8 — Rotation du O (ROT-05) — O, rotation → blocks unchanged

## Plan

### Scope
In: rotation state on the active piece, rotated shapes (ROT-01/02 formulas), position-validity check reuse (`collides`), pure actions left / right / rotate clockwise / rotate counter-clockwise on `GameState`, grid-notation board fixture helper.
Out: keyboard mapping, DAS/ARR (task `keyboard-input`); gravity, soft/hard drop, lock (task `gravity-drops-and-lock`); wall kicks (excluded by spec, ROT-04).

### Domain model change (`src/core/pieces.ts`)
1. `export type Rotation = 0 | 1 | 2 | 3` (number of clockwise quarter turns from the PCE-02 rotation-0 drawing).
2. `ActivePiece` gains a required `readonly rotation: Rotation` field. Chosen over storing the shape matrix in the piece: the state stays small, plain and serialisable, `PIECE_SHAPES` stays the single authoritative source (team-practices "Core domain model"), and the renderer/preview can derive the shape.
3. `rotateShapeClockwise(shape: readonly string[]): string[]` — ROT-01 literally: `new[row][col] = old[N-1-col][row]`. `rotateShapeCounterClockwise` — ROT-02 literally: `new[row][col] = old[col][N-1-row]`. Both implemented from the spec formulas (not one as 3× the other) so each rule is directly traceable and AC-02.5 independently checks ROT-02.
4. `pieceShape(piece: ActivePiece): readonly string[]` — `PIECE_SHAPES[type]` rotated clockwise `rotation` times (rotation 0 returns the stored shape unchanged).
5. `pieceBlocks(piece)` reads `pieceShape(piece)` instead of `PIECE_SHAPES[piece.type]` — stays the only way to get absolute coordinates; `collides` therefore handles rotated pieces with no change.
6. `spawnPiece` (`src/core/game.ts`) returns `rotation: 0` (SPN-02).

### Actions (`src/core/movement.ts`, new file, re-exported from `index.ts`)
- Private `tryPlace(state, candidate: ActivePiece): GameState` — COL-02: returns `{ ...state, active: candidate }` if `!collides(state.board, candidate)`, otherwise returns **the same `state` reference** (refusal = no effect, no error, no flag). Validity (COL-01) = `!collides(...)`; no separate `isValidPosition` function (DRY — `collides` already encodes COL-01: in-bounds 0..9 / 0..19 and empty cell, blocks only).
- `moveLeft(state)` — MOV-01: candidate `x - 1`.
- `moveRight(state)` — MOV-02: candidate `x + 1`.
- `rotateClockwise(state)` — ROT-01/03: candidate `rotation: (rotation + 1) % 4`, same `x, y` (box top-left fixed = ROT-03); ROT-04: no offset tried.
- `rotateCounterClockwise(state)` — ROT-02: candidate `rotation: (rotation + 3) % 4`.
- MOV-03 / ROT-07: actions only touch `active`; `board`, `next`, `gameOver` are carried over untouched (no lock logic exists here — the lock belongs to the gravity task).
- ROT-05: for `O`, rotation index changes but the rotated 2×2 square is identical, so the blocks are unchanged and the action is accepted (it is never refused, since the blocks equal the current valid ones). Decision: keep the rotation index cycling for O too (uniform rule, no special case — KISS); tests assert blocks, not the index.
- Actions on a `gameOver` state: out of scope (the input layer / app state machine gates actions, INP-06 in `game-over-and-restart`). No guard added (YAGNI); note it in shared-context if it surfaces.
- No `Action` union / `applyAction` dispatcher yet (YAGNI): the keyboard task will define the action type it needs and map to these four functions.

### Test support (`src/core/test-helpers.ts`)
- `boardFromGrid(rows: readonly string[]): Board` — team-practices grid notation: one string per row, `.` = empty, `#` = occupied (stored as a fixed piece type, e.g. `'Z'`, since `Cell = PieceType | null`), any piece letter (`T`, `I`…) = block of the active piece → treated as **empty** on the board (the active piece is described separately by its `ActivePiece` value; letters only document where it is). Rows are top-aligned: fewer than 20 rows → remaining rows empty. Throws if a row is not exactly 10 characters, if more than 20 rows, or on an unknown character (fixture typos fail loudly).
- `sortedBlocks(piece)` helper moved from `game.test.ts` to `test-helpers.ts` (reused by movement tests — DRY), returning `[x, y]` pairs sorted by `y` then `x`.
- Migrate `game.test.ts` `boardWith(coord list)` fixtures to `boardFromGrid` (team-practices requires the grid notation; we touch this file anyway for the `rotation` field).

### TDD order (failing test first, `describe` cites AC + rule IDs)
1. `src/core/test-helpers.test.ts`: small `describe('boardFromGrid (test fixture)')` covering top-aligned padding to 20 rows, `#` → occupied, piece letters → empty, throw on bad row width / unknown character (fixture bugs would otherwise give false greens).
2. `pieces.test.ts`: ROT-01 / ROT-02 on the T shape (expected matrices from AC-02.4 / AC-02.5 written in spec notation); ROT-06 at the shape level — 4× clockwise and 4× counter-clockwise return the original for all 7 types; clockwise then counter-clockwise = identity; ROT-05 — O shape unchanged by either rotation; `pieceShape` for rotation 0 equals `PIECE_SHAPES`; `pieceBlocks` with a rotated piece (e.g. vertical I at `rotation: 1` → column `x + 2`).
3. Update `game.test.ts`: `spawnPiece(...)` / `spawnNextPiece` expectations include `rotation: 0`; `collides` literals include `rotation: 0`; fixtures via `boardFromGrid`.
4. `movement.test.ts`:
   - AC-02.1 (MOV-01): `startGame(sequenceRandom('T','O'))` then `moveLeft` → sorted blocks `(3,0) (2,1) (3,1) (4,1)`.
   - MOV-02: T at spawn, `moveRight` → `x = 4`.
   - AC-02.2 (COL-01, COL-02): T at `x = 0, rotation 0` (block in column 0), `moveLeft` → returned state `toBe` the input (same reference) and active unchanged.
   - Right-wall mirror (COL-01): T with a block in column 9, `moveRight` refused.
   - AC-02.3 (COL-02): O at `x = 4, y = 0`, grid with `#` at `(6,1)`, `moveRight` refused.
   - AC-02.4 (ROT-01, ROT-03): T `{x:3, y:1, rotation:0}` on empty board, `rotateClockwise` → `pieceShape` equals `['.X.', '.XX', '.X.']`, `x = 3, y = 1`.
   - AC-02.5 (ROT-02): same, `rotateCounterClockwise` → `['.X.', 'XX.', '.X.']`, box unchanged.
   - AC-02.6 (ROT-04, COL-02): I `{x:-2, y:5, rotation:1}` (vertical, blocks at column 0 — box column 2 after one clockwise turn; verify by asserting the blocks are in column 0 in the Given), `rotateClockwise` and `rotateCounterClockwise` both refused → same state reference, rotation still 1. Note: from rotation 1, clockwise → rotation 2 puts the horizontal row at box row 2 (`x -2..1`), counter-clockwise → rotation 0 at row 1 (`x -2..1`): both out of the board → refused. Good, both directions exercise the AC.
   - Spec edge case (ROT-04): I at spawn (`y = -1`), rotation → refused (vertical blocks at `y = -1`); after `y = 0` it becomes possible.
   - Spec edge case: horizontal I against the right wall (blocks in columns 6–9, box `x = 6`) + rotation clockwise → vertical column `x + 2 = 8` fits → accepted; with an occupied cell on that column → refused. (Spec says "si la position verticale … sort du puits ou chevauche un bloc" — test the overlap variant; for counter-clockwise the column is `x + 1 = 7`, also in the board.)
   - Rotation blocked by an occupied cell (COL-02) on a T in the middle of the board.
   - AC-02.7 (ROT-06): `it.each(PIECE_TYPES)` piece at `x = 3, y = 5` on empty board, 4× `rotateClockwise` → `toEqual` the initial active piece (shape and position). Also check each intermediate rotation was accepted (rotation index advanced), otherwise a fully refused cycle would pass vacuously.
   - AC-02.8 (ROT-05): O at spawn, `rotateClockwise` and `rotateCounterClockwise` → same blocks.
   - MOV-03 / ROT-07: a piece resting on the floor / on a stack (grid fixture), `moveLeft` / `rotateClockwise` → `board` reference unchanged, `next` and `gameOver` unchanged (no lock happened).
   - Purity: input state deep-equal to a `structuredClone` snapshot after each action.
5. `npm test`, `npm run typecheck` (both tsconfigs; core purity barriers), `npm run build`.
6. Shared-context capture during build: `ActivePiece.rotation` contract change + `pieceShape` + action names in "API & Contracts modified"; `boardFromGrid` convention in "Decisions & Conventions".

### Self-critique (corrections applied above)
- **Vacuous ROT-06** — `rotation % 4` makes 4 turns trivially return to the start even if every rotation were refused or the formula wrong. Corrected: AC-02.7 also asserts each step was accepted, and the shape-level tests check 4× the real matrix transform (not the index) returns the original, plus the explicit T matrices from AC-02.4/05 pin the formula direction.
- **Formula direction risk** — ROT-01 `new[r][c] = old[N-1-c][r]` is easy to transpose wrongly; the AC-02.4 expected matrix is the oracle. Implement both formulas literally, do not derive CCW as 3× CW (keeps ROT-02 independently tested).
- **AC-02.6 coordinates** — "boîte en x = -2, blocs en colonne 0" only holds for the I at `rotation: 1` (column index 2 in the 4×4 box after a clockwise turn from `....|XXXX|....|....`: `new[r][c] = old[3-c][r]` → X where `3-c = 1` → `c = 2`). Verified by computation; the test asserts the Given blocks explicitly, so a wrong assumption fails loudly instead of testing the wrong situation. `y` chosen in the middle of the board (e.g. 5) so only the wall causes the refusal.
- **AC-02.2 "un bloc en colonne 0"** — T rotation 0 at `x = 0` has blocks at `(1,y) (0,y+1) (1,y+1) (2,y+1)` → column 0 present. Fine. Also possible with T `rotation: 1` at `x = -1` (empty box column outside the board): add as an extra case to prove empty box cells outside the board don't block and blocks do (SPN-03 consistency).
- **Refusal identity** — returning the same reference makes "no effect" trivially checkable and cheap; document it as the contract so the input layer can detect refusals by reference if ever needed (not required now).
- **Breaking `ActivePiece` change** — every literal `{ type, x, y }` in existing tests and code breaks at compile time (good: the type checker finds them all). Vitest does not type-check: run `npm run typecheck` to catch missed literals in tests. `toEqual({ type, x, y })` assertions would fail at runtime too (extra key) — update them.
- **`noUncheckedIndexedAccess`** — matrix indexing in the rotate functions returns `string | undefined`; build rows with `Array.from` / `map` over indices and handle `undefined` with a fallback (`?? '.'`), not scattered `!`.
- **Architecture scan** — new `movement.ts` and helpers must not contain forbidden identifiers or imports outside `src/core/`; `index.ts` must re-export `movement.ts`.
- **Fixture '#' type** — `#` stored as `'Z'` (arbitrary): tests must not assert on that type; only emptiness matters for collisions here. Existing SPN-04 test asserts `board[1][4] === 'Z'` — keep consistent by using the same constant.
- **Scope** — no gravity/down move, no dispatcher, no game-over guard (YAGNI). The gravity task will reuse `tryPlace`-like logic: if it needs it, it can export it then; noted here rather than exporting prematurely.
- **Non-interactive defaults chosen at start** — worktree: no (user requirement), branch `test-before-demo` (user requirement, no branch creation).

## Progress

## Retro
- Slowdowns: none significant — validated on the first pass (GO + PASS); the breaking `ActivePiece.rotation` change was caught entirely by `npm run typecheck`, as planned.
- Missing configuration: none; the new fixture helper (`boardFromGrid`), the rotation model and the refused-action contract were migrated to `team-practices.md` so following tasks (gravity, keyboard) reuse them.
- Plan precision: sufficient — AC coordinates (notably AC-02.6) were computed in the self-critique, and the vacuous ROT-06 risk was anticipated.
