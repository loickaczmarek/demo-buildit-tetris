# gravity-drops-and-lock

## Status
to-ship

## Branch
test-before-demo

## Worktree path
none

## Goal
Implémente `specs/04-gravity-and-drops.md` : gravité basée sur le temps écoulé injecté (GRV-01..04), verrouillage immédiat (LCK-01..04), chute accélérée (SFT-01..05) et instantanée (HRD-01..04) avec leurs points. LCK-03 est posé ici sous forme de séquence post-verrouillage ; les étapes « suppression des lignes » et « score/niveau » sont branchées par les tasks `line-clear` et `score-and-levels`. L'intervalle de gravité est fixé à 1 000 ms (niveau 1) en attendant la table SPD-01. (Plan task: `.scratch/plan/task-gravity-drops-and-lock.md`)

## Acceptance Tests
(Given/When/Then details in `specs/04-gravity-and-drops.md` §Critères d'acceptation — each test cites its AC and rule IDs.)
- AC-04.1 — Descente par la gravité (GRV-01, GRV-03) — T at spawn, level 1, 1 000 ms elapse → piece one row lower
- AC-04.2 — Pas de descente avant l'intervalle (GRV-03) — 999 ms elapse → piece unchanged
- AC-04.3 — Verrouillage au sol (LCK-01, LCK-02) — O with bottom blocks on row 19, gravity tick → cells `(4,18) (5,18) (4,19) (5,19)` hold `'O'` and a new active piece spawns
- AC-04.4 — Glissement avant verrouillage (LCK-04) — piece resting on a block, empty column to its right, move right before the next tick → at the tick it falls into the free column instead of locking
- AC-04.5 — Chute accélérée (SFT-01, SFT-02, SFT-03) — T at spawn, level 1, score 0, `↓` held 100 ms → 3 rows down (1 immediate + 2 × 50 ms), score 3
- AC-04.6 — Chute instantanée (HRD-01, HRD-02, HRD-03) — O on rows 0–1, empty board, score 0, hard drop → locked on rows 18–19, score 36
- AC-04.7 — Chute instantanée sur un empilement (HRD-01) — O in columns 4–5, row 19 full except columns 4 and 5, hard drop → locked on rows 18–19, columns 4–5
- AC-01.5 revérifié bout en bout avec un vrai verrouillage (RNG-02, RNG-03) — generator `L, S, I`, game starts then a piece locks through the real lock path (not `spawnNextPiece` directly) → active `L` / next `S`, then active `S` / next `I`
- Cas limite (GRV-04) — several ticks in one frame, the piece locks at the first → the remaining ticks do not apply to the new piece (counter reset at spawn)

## Plan

### Scope
In: gravity counter fed by injected elapsed time; gravity tick (step down or lock); lock pipeline (merge → [line-clear hook] → [score hook] → next piece → game-over check via existing `spawnNextPiece`); soft drop (press / hold / release); hard drop; drop points; `score` field.
Out: line clearing (task `line-clear`), line/level counters and SPD-01 table (task `score-and-levels`), keyboard mapping of `↓` / Space (task `keyboard-input`), rAF loop and 100 ms delta cap NFR-06 (loop task — the cap is applied by the caller, the core just consumes the delta it gets), game-over UI/restart.

### Domain model change (`src/core/game.ts`)
`GameState` gains three required fields, initialised by `startGame`:
- `score: number` — 0 at start (SFT-03 / HRD-03 points; `score-and-levels` will add `lines` / `level`).
- `gravityElapsed: number` — GRV-03 accumulator in ms, 0 at start.
- `softDropping: boolean` — whether `↓` is held (SFT-01/05), false at start.
`spawnNextPiece` resets `gravityElapsed` to 0 (GRV-04) — placed there so every spawn path honours the rule (single source). It keeps `softDropping` (key state, not piece state — see decisions).
Existing `game.test.ts` expectations comparing whole states/objects are updated for the new fields (grep `toEqual` on states; the `spawnNextPiece` purity snapshot keeps working).

### Constants (`src/core/gravity.ts`)
- `GRAVITY_INTERVAL_MS = 1000` — level 1 (GRV-02 / SPD-01 placeholder; comment: replaced by the level table in `score-and-levels`). Exposed through a private `gravityInterval(state)` function so that task only changes one place.
- `SOFT_DROP_INTERVAL_MS = 50` (SFT-01).
- `SOFT_DROP_POINTS_PER_ROW = 1`, `HARD_DROP_POINTS_PER_ROW = 2` (SFT-03, HRD-03).

### Lock pipeline (`src/core/lock.ts`, new, re-exported from `index.ts`)
- `mergePiece(board, piece): Board` — LCK-02: new board (no mutation) where each block of `pieceBlocks(piece)` holds `piece.type`.
- `lockPiece(state, random): GameState` — LCK-03 in order, as an explicit sequence in the function body:
  1. `board = mergePiece(...)`;
  2. comment placeholder `// LCK-03.1 — line clear: plugged in by task line-clear`;
  3. comment placeholder `// LCK-03.2 — score/lines/level: plugged in by task score-and-levels`;
  4. `spawnNextPiece({ ...state, board }, random)` → step 3 (next becomes active, new draw) and step 4 (game-over check SPN-04) plus GRV-04 reset.
  No empty hook functions (YAGNI) — comments mark the insertion points.

### Gravity and drops (`src/core/gravity.ts`, new, re-exported from `index.ts`)
- Private `stepDown(state, random, points)`: candidate `y + 1`; if `!collides` → `{ ...state, active: candidate, score: score + points }`; else → `lockPiece(state, random)` (LCK-01 / SFT-04). Returns `{ state, locked: boolean }` so callers know whether a lock happened.
- `tick(state, elapsedMs, random): GameState` — GRV-01/03, SFT-01:
  - if `state.gameOver` → return `state` (same reference; nothing moves after game over).
  - `interval = softDropping ? Math.min(SOFT_DROP_INTERVAL_MS, gravityInterval(state)) : gravityInterval(state)` (SFT-01 "or the gravity interval if shorter"; edge case "soft drop and gravity do not stack").
  - `counter = gravityElapsed + elapsedMs`; `while (counter >= interval)`: `counter -= interval`; `stepDown` with points = `softDropping ? 1 : 0`; if it locked → return the post-lock state as is (its counter is already 0 via `spawnNextPiece`, so the remaining ticks are dropped — GRV-04 edge case); stop also if game over.
  - Otherwise return with `gravityElapsed: counter`.
  - Threshold: `>=` (AC-04.1: exactly 1 000 ms gives a tick; GRV-03 says "dépasse" but the AC is authoritative and AC-04.2 at 999 ms stays consistent).
  - No special case for `elapsedMs === 0` (KISS): always returns a state with the updated counter.
- `startSoftDrop(state, random): GameState` — SFT-02: if already `softDropping` → return `state` unchanged (key-down auto-repeat safety; NFR-03 is the input layer's job but the core stays idempotent). Else: `softDropping: true`, `gravityElapsed: 0`, then one immediate `stepDown` with 1 point (may lock — SFT-04).
- `stopSoftDrop(state): GameState` — SFT-05: `softDropping: false`; counter kept (it is < 50 ms, negligible; normal gravity resumes from it). If not soft dropping → same reference.
- `landingPiece(state): ActivePiece` — HRD-01: lowest valid `y` reachable by moving straight down from the current position (loop `y + 1` while `!collides`). Exported because AC-04.7 asserts the landing position independently of line clearing (see self-critique) and the ghost-free renderer may not need it otherwise.
- `hardDrop(state, random): GameState` — HRD-01..04: `landed = landingPiece(state)`; `distance = landed.y - active.y`; `lockPiece({ ...state, active: landed, score: score + 2 * distance }, random)`. HRD-04 falls out naturally (distance 0 → lock in place, 0 point).
- Actions on a `gameOver` state (`startSoftDrop`, `hardDrop`): return `state` unchanged, same as `tick` — cheap guard preventing locks/draws after the end. (Movement actions remain unguarded as decided in movement-and-rotation.)

### TDD order (failing test first; `describe` cites AC + rule IDs; fixtures via `boardFromGrid`, positions via `sortedBlocks`)
1. `lock.test.ts`:
   - LCK-02: `mergePiece` on an empty board with an O at `(4,18)` → those 4 cells hold `'O'`, rest null; input board not mutated.
   - AC-01.5 end to end (RNG-02, RNG-03): `random = sequenceRandom('L','S','I')`; `startGame` → active L / next S; `hardDrop(started, random)` (the real lock path) → active `S` at spawn, next `I`; board contains the locked L blocks. Also via `tick` until lock? one path is enough — hard drop is the shortest real lock path; AC-04.3 covers the gravity lock path.
   - SPN-04 via lock: board filled so the next spawn overlaps → `gameOver: true` after lock.
2. `gravity.test.ts`:
   - AC-04.1 (GRV-01, GRV-03): `startGame(sequenceRandom('T','O'))`, `tick(s, 1000, random)` → `active.y === 1`, `x`/rotation unchanged, `gravityElapsed === 0`.
   - AC-04.2 (GRV-03): `tick(s, 999)` → active `toEqual` the spawn piece, `gravityElapsed === 999`.
   - GRV-03 accumulation across frames: `tick(tick(s, 600), 600)` → y = 1, `gravityElapsed === 200` (counter minus interval, not reset) — proves time-based accumulation (NFR-04: 60 frames of 16.67 ms ≈ 1 tick).
   - Multiple ticks in one frame: 2 500 ms in an empty well → y = 2, counter 500 (applied one by one).
   - No points from gravity (SFT-03): score stays 0 after gravity steps.
   - AC-04.3 (LCK-01, LCK-02): O `{x:4, y:18}` on empty board, `tick(s, 1000, random)` → cells `(4,18) (5,18) (4,19) (5,19)` === `'O'`, active = `spawnPiece(previous next)`, next = new draw, `gravityElapsed === 0`.
   - LCK-01 on a stack (not only the floor): piece resting on `#` cells → locks above them.
   - AC-04.4 (LCK-04): grid with a block under the piece and a free column on its right (e.g. O at `x:4, y:16`, `#` at `(4,18) (5,18)`, columns 6 empty below) → `moveRight` then `tick(…, 1000)` → active `y === 17` at `x === 5`, board unchanged (no lock). Control: without the move, the same tick locks (proves the Given really rests).
   - GRV-04 edge case: O resting on the floor with `gravityElapsed` 0, `tick(s, 2500, random)` (well above one interval; spec mentions the 100 ms cap with fast levels — the cap is the loop's job, so the core test just injects a multi-interval delta) → piece locked, new active **at spawn position** (y unchanged), `gravityElapsed === 0`.
   - AC-04.5 (SFT-01, SFT-02, SFT-03): `startSoftDrop(s, random)` → y = 1, score 1; then `tick(…, 100, random)` → y = 3, score 3. Also check intermediate: after `tick(…, 49)` still y = 1.
   - SFT-01 "or gravity interval if shorter": not testable with a fixed 1 000 ms interval without a test seam → covered by the `Math.min` expression only; note it for `score-and-levels` (AC-06.x with level ≥ 15 = 100 ms is still > 50 ms, so the `min` never actually bites with the spec table — keep `min` per spec wording, trivial).
   - SFT-04: soft drop step on a resting piece locks it (both via `startSoftDrop` immediate step and via a soft-drop tick); score counts only rows actually descended.
   - SFT-05: `stopSoftDrop` → `softDropping: false`; next 50 ms tick does not move; 1 000 ms moves one row with no point.
   - `startSoftDrop` while already soft dropping → same reference (no extra immediate step).
   - AC-04.6 (HRD-01, HRD-02, HRD-03): `startGame(sequenceRandom('O','T','I'))`, `hardDrop` → board cells `(4,18) (5,18) (4,19) (5,19)` === `'O'`, score 36, active is the T at spawn.
   - AC-04.7 (HRD-01): grid with row 19 `####..####`, O at spawn → `landingPiece` blocks `(4,18) (5,18) (4,19) (5,19)`; `hardDrop` → score 36, the O cells at rows 18–19 columns 4–5 are `'O'`. (Board assertion valid until line-clear exists; see self-critique.)
   - HRD-04: O already resting → `hardDrop` locks in place, score unchanged.
   - Game over guard: `tick` / `hardDrop` / `startSoftDrop` on a `gameOver` state → same reference, no draw (use `sequenceRandom()` empty so an unexpected draw throws).
   - Purity: input state deep-equals a `structuredClone` snapshot after `tick`, `hardDrop`, `startSoftDrop`.
3. Update `game.test.ts`: `startGame` initial `score 0`, `gravityElapsed 0`, `softDropping false`; `spawnNextPiece` resets `gravityElapsed` (GRV-04) and keeps `softDropping`.
4. `architecture.test.ts` must stay green (no `Date.now`/timers in gravity code — elapsed time is a parameter).
5. `npm test`, `npm run typecheck`, `npm run build`.
6. Shared-context capture during build: `GameState` new fields + `tick` / `startSoftDrop` / `stopSoftDrop` / `hardDrop` / `landingPiece` / `lockPiece` / `mergePiece` in "API & Contracts modified"; LCK-03 hook placement in `lockPiece` and `gravityInterval(state)` seam in "Decisions & Conventions"; AC-04.7 / line-clear interaction in "Constraints discovered".
7. Stage every created/modified file outside `.scratch/` and check `git status --porcelain` before `to-validate`. Do not touch the user's uncommitted edits in `.scratch/plan/` beyond what the workflow requires.

### Self-critique (corrections applied above)
- **GRV-03 wording vs AC-04.1** — "dès qu'il dépasse" would suggest `>`, but AC-04.1 requires a tick at exactly 1 000 ms. Decision: `>=`; AC-04.2 (999 ms) pins the lower side.
- **AC-04.7 vs future line clear** — locking the O completes row 19; once `line-clear` lands, row 19 is removed and the O's top half moves to row 19, breaking a board-based assertion. Correction: AC-04.7 asserts the landing position via `landingPiece` (lock position, independent of clearing) plus score 36; the board assertion is kept for now and flagged in shared-context so the line-clear task updates it rather than "fixing" the drop.
- **Lock detection in `tick`** — comparing piece identity to detect a lock is fragile (the new piece could equal the old one). Correction: private `stepDown` returns `{ state, locked }`.
- **GRV-04 placement** — resetting the counter inside `tick` only would miss the hard-drop and soft-drop lock paths. Correction: reset in `spawnNextPiece`, the single spawn path.
- **Soft drop state location** — keeping "↓ held" only in the input layer would force the loop to re-implement the 50 ms rhythm and the "no stacking with gravity" edge case outside the core. Correction: `softDropping` flag in the core, one accumulator shared with gravity, interval switched by the flag. The input layer will only call `startSoftDrop` on key-down and `stopSoftDrop` on key-up.
- **Soft drop across pieces** — spec silent on whether holding `↓` continues on the next piece. Default: `softDropping` survives the spawn (it mirrors the key state); the new piece's first soft step comes 50 ms after spawn (counter reset, no immediate step since SFT-02 is tied to the key press). Noted as decision.
- **Counter on soft-drop press/release** — press resets the counter to 0 so the 50 ms rhythm starts at the immediate step (AC-04.5 needs exactly 2 steps in 100 ms; a leftover gravity counter of e.g. 900 ms would otherwise produce an extra step). Release keeps the counter (< 50 ms leftover, harmless).
- **Score before lock** — drop points are added before `lockPiece` so the future score step (LCK-03.2) sees a consistent score; AC-06.7 (drop bonuses independent of level) stays satisfiable.
- **Game over** — without a guard, `tick` after game over would keep locking/drawing and could exhaust `sequenceRandom` in tests or corrupt state. Guard added on `tick`, `startSoftDrop`, `hardDrop`.
- **NFR-06 cap** — not the core's job (loop task); the core accepts any delta. Documented so validation does not expect a cap in `tick`.
- **SFT-01 `min`** — untestable with the fixed 1 000 ms interval; kept per spec, flagged for `score-and-levels`.

## Progress

## Retro
- Slowdowns: none notable — no NO-GO cycle; validated first pass.
- Missing configuration: none; durable decisions (lock pipeline, gravity seam, soft-drop state, NFR-06 cap ownership) and pending test updates migrated to `team-practices.md`.
- Plan precision: sufficient — self-critique anticipated the AC-04.7 / line-clear interaction and the GRV-04 reset placement.
