# score-and-levels

## Status
to-ship

## Branch
test-before-demo

## Worktree path
none

## Goal
Implémente la partie logique de `specs/06-score-and-levels.md` : score (SCO-01..05), lignes et niveaux (LVL-01..04), table de vitesse plafonnée (SPD-01, SPD-02). Branche l'étape 2 de LCK-03 et remplace l'intervalle de gravité fixe par la table. L'affichage HUD-01 est traité dans `game-loop-and-rendering` (already shipped). Plan task file: `.scratch/plan/task-score-and-levels.md`.

## Acceptance Tests
- AC-06.1 — État initial (SCO-01, LVL-01, LVL-02): new game → score = 0, lines = 0, level = 1, interval = 1 000 ms
- AC-06.2 — Une ligne au niveau 1 (SCO-02): score 0, level 1, a lock clears 1 line → score 100
- AC-06.3 — Quatre lignes au niveau 3 (SCO-02): score 0, level 3, a lock clears 4 lines → score 2 400
- AC-06.4 — Multiplicateur avant passage de niveau (SCO-02, LVL-03): 8 lines, level 1, score 0, a lock clears 3 lines → score 500 (level 1 applied), lines = 11, level = 2
- AC-06.5 — Passage au niveau 2 (LVL-03, LVL-04, SPD-01): 9 lines, level 1, a lock clears 1 line → level 2 and the next piece falls at 900 ms per row
- AC-06.6 — Plafond de vitesse (SPD-01, SPD-02): 160 lines → level 17, interval 100 ms, and 1 cleared line earns 1 700 points
- AC-06.7 — Bonus de chute indépendants du niveau (SCO-03, SCO-04): level 5, a hard drop over 10 rows completing no line → score +20
- Additional (requester) — SFT-01: soft drop rhythm is "50 ms, or the gravity interval if shorter" — add a test now that the interval varies by level

## Plan

### Implementation context (from the requester)
- `lockPiece` in `src/core/lock.ts` gets `linesCleared` from `clearLines` but doesn't use it yet (the `LCK-03.2` comment marks where score/level plug in).
- `gravityInterval(state)` in `src/core/gravity.ts` takes a parameter it doesn't use yet — plug the level speed there.
- `GameState` already has `score`, `level` (starts 1), `lines` (starts 0); the HUD in `src/render/` already displays them (no render change needed).
- Spec note: GRV-03 says the tick fires when the counter "dépasse" the interval while AC-04.1 expects it at exactly 1 000 ms; the code follows AC-04.1 (`counter >= interval`). Don't change it; all new interval tests stay consistent with it (step at exactly `interval` ms, none at `interval - 1`).
- Board fixtures must use the spec grid notation (`boardFromGrid` from `src/core/test-helpers.ts`). See `.buildit/guidelines/team-practices.md`.
- shared-context.md: no API change, constraint or decision recorded by other branches — nothing to conform to.

### Steps (TDD: failing tests first, then implementation)

1. **New pure module `src/core/score.ts`** (core purity rules apply: imports only from `./game` type, no browser API), single authoritative place for spec 06 rules:
   - `LINE_CLEAR_POINTS` — SCO-02 table `{1: 100, 2: 300, 3: 500, 4: 800}` (indexed by lines cleared; `0` → 0 points).
   - `levelForLines(lines: number): number` — LVL-03 `1 + Math.floor(lines / 10)`, no maximum.
   - `gravityIntervalForLevel(level: number): number` — SPD-01 table as an array indexed by `level - 1` (`[1000, 900, 800, 700, 600, 500, 450, 400, 350, 300, 250, 200, 150, 120, 100]`), levels ≥ 15 clamp to the last entry (SPD-02).
   - `applyLineClear(state: GameState, linesCleared: number): GameState` — LCK-03.2: `score += LINE_CLEAR_POINTS[linesCleared] × state.level` (level **before** update, SCO-02), `lines += linesCleared` (LVL-01), `level = levelForLines(newLines)` (LVL-03). When `linesCleared === 0` return the same state reference (no allocation, consistent with the "refused action returns same ref" convention).
   - Export it from `src/core/index.ts` (barrel).
2. **`src/core/lock.ts`**: destructure `{ board, linesCleared }` from `clearLines`, then `spawnNextPiece(applyLineClear({ ...state, board }, linesCleared), random)` — keep the explicit LCK-03.1 → .2 → .3/4 order and replace the placeholder comment with the real step.
3. **`src/core/gravity.ts`**: remove `GRAVITY_INTERVAL_MS`; `gravityInterval(state)` returns `gravityIntervalForLevel(state.level)` (GRV-02 / SPD-01). Keep `stepInterval` with `Math.min(SOFT_DROP_INTERVAL_MS, gravity)` (SFT-01). Update the stale placeholder comments.
4. **LVL-04** needs no extra code: `tick` reads the interval once from the pre-lock state, but returns immediately when a step locks (remaining ticks dropped, GRV-04), and `spawnNextPiece` resets `gravityElapsed`; the next `tick` reads the new level. Prove it with the AC-06.5 test (below), not with new code.
5. **Update comments** in `src/core/game.ts` (`GameState` score/level/lines comments saying "line points arrive with score-and-levels" / "evolved by score-and-levels") to describe the current behaviour.
6. **Existing tests to update** (expected behaviour change, not regressions):
   - `src/core/gravity.test.ts` AC-04.7 "locks it there for 36 points; the completed row 19 is cleared…": the clear now earns 100 × level 1 → expected score `136` (36 hard-drop + 100 line). Spec AC-04.7 states no score, so this is consistent; rename the test title accordingly and cite SCO-02.
   - `src/core/lock.test.ts` line 32 comment ("level and lines survive a lock unchanged until score-and-levels"): the L locks with no line, so `[1, 0]` stays — reword the comment (CLR-06: 0 line → no change).
   - Run the full suite after step 2 to catch any other hidden score assertion.

### Tests (new file `src/core/score.test.ts`, each `describe` cites rule IDs)
Fixture strategy for N cleared lines (N = 1..4): `boardFromGrid` with the bottom N rows `'#########.'` (column 9 free) and the rows above empty; active piece = vertical `I` (`{ type: 'I', x: 7, y: 16, rotation: 1 }` → blocks at column 9, rows 16–19 — verify with `sortedBlocks` in the test or derive y from `landingPiece`); call **`lockPiece`** directly (not `hardDrop`, which would add HRD-03 points and blur the line points). Exactly the bottom N rows become full → N lines cleared. Build state with a small `stateWith({ board, active, score, level, lines })` helper over `startGame(sequenceRandom(...))`.
- AC-06.1: `startGame` → score 0, lines 0, level 1; `gravityIntervalForLevel(1) === 1000`; through `tick`: 999 ms no move, 1 000 ms one row (consistent with AC-04.1/04.2).
- AC-06.2: level 1, 1 line → score 100, lines 1, level 1.
- AC-06.3: level 3 (lines 20), 4 lines → score 2 400, lines 24, level 3.
- AC-06.4: lines 8, level 1, 3 lines → score 500, lines 11, level 2.
- AC-06.5: lines 9, level 1, 1 line → level 2; then the **spawned next piece**: `tick(after, 899)` leaves it in place, `tick(after, 900)` moves it down one row (LVL-04 + SPD-01). Also assert the locking frame does not carry ticks over to the new piece (`after.gravityElapsed === 0`).
- AC-06.6: `levelForLines(160) === 17`; `gravityIntervalForLevel(17) === 100`; state lines 160 / level 17 locking 1 line → +1 700, lines 161, level 17; plus through `tick` at level 17: 99 ms no move, 100 ms one row.
- SPD-01 table: `it.each` over all 15 rows + level 16/100 (`gravityIntervalForLevel`), and `levelForLines` boundaries (0→1, 9→1, 10→2, 19→2, 20→3).
- SCO-02 table: 2 lines at level 1 → 300 (covers the 2-line row; 1/3/4 covered by AC-06.2/04/03).
- CLR-06 / 0 line: a lock without full row leaves score/lines/level unchanged.
- SCO-05: no cap — e.g. level 100 (lines 990), 4 lines → +80 000, integer.
- AC-06.7 (SCO-04): level 5 (lines 40), `O` spawned at y 0 over a stack whose top occupied row under columns 4–5 is row 12 (fixture rows 12–19 `'#########.'`-like but **never full**: leave at least one free column so no line completes) → O lands at y 10 → `hardDrop` gives score +20, lines unchanged. Verify landing via `landingPiece(...).y - active.y === 10`.
- SCO-03 at level 5: soft drop (press + hold 100 ms on empty board) → +3 points, same as level 1 (level-independent).
- SFT-01 (requester's extra test): at level 17 (gravity 100 ms), press ↓ then hold 100 ms → 3 rows (1 immediate + 2 × 50 ms), proving soft drop picks 50 ms over a 100 ms gravity; contrast with gravity alone at level 17: 100 ms → 1 row.
- Purity: `score.ts` is picked up by `architecture.test.ts` automatically (check it scans all `src/core/*.ts`; if it uses an explicit list, add the file).

### Verification
- `npm test`, `npm run typecheck`, `npm run build` (`tsconfig.core.json` must accept `score.ts`), lint if configured.
- No frontend change (HUD already wired) → no Playwright run required; optionally reuse the existing smoke test.
- Stage every created/modified file outside `.scratch/` before `to-validate` (`git status --porcelain` check); never stage the user's `.scratch/plan/` edits or `.claude/settings.local.json`.

### Self-critique (applied above)
- **SFT-01 "gravity if shorter" branch is unreachable**: SPD-01 floors the interval at 100 ms, always > 50 ms, so `Math.min(50, gravity)` always yields 50. The requester's assumption ("becomes testable now that the interval varies") only partly holds: the observable part is "50 ms is used even when gravity is fast (100 ms)", tested at level 17. The `gravity < 50` side cannot be reached through the public API; do **not** add a test hook or export `gravityInterval` just for it (YAGNI). Keep the `Math.min` (it encodes SFT-01 literally, zero cost) and document it in the test comment. Record in the final report.
- **Score must use the pre-update level** (SCO-02 / AC-06.4): compute points before recomputing level in `applyLineClear` — AC-06.4 and AC-06.6 guard it.
- **Store vs derive level**: `level` stays stored in `GameState` (HUD contract, existing tests) but is always recomputed from `lines` in `applyLineClear` — single source of the formula in `levelForLines`. Fixtures that set `level` must set a consistent `lines` (level 3 ↔ lines 20..29, level 5 ↔ 40, level 17 ↔ 160) to avoid hiding bugs.
- **LVL-04 with several ticks in one frame**: the old interval is never applied to the new piece because `tick` returns at the lock; covered by AC-06.5 (`gravityElapsed === 0`, 899/900 ms checks).
- **Hard drop that clears lines**: score = drop points + line points; the AC-04.7 test changes (136). Hard-drop points are added before `lockPiece`, so order is preserved.
- **Game over at spawn after a clear**: LCK-03.2 runs before the spawn check, so the score still counts — implicit in the pipeline order; no extra test needed beyond the lock order.
- **Vertical I fixture coordinates**: rotation 1 of I must put blocks in column `x + 2`; verify with `sortedBlocks` in the test rather than assuming (fallback: compute `x` from the shape).
- **`LINE_CLEAR_POINTS` lookup with > 4 lines** is impossible (a piece spans ≤ 4 rows); typed as a record keyed 0..4, no defensive branch.

## Progress

## Retro
- Slowdowns: none notable — validate GO + PASS on the first cycle (235 tests, typecheck, build clean; orchestrator Playwright smoke OK).
- Missing config: team-practices.md carried forward-looking "until score-and-levels" notes (SFT-01 pending test, LCK-03.2 placeholder, fixed gravity interval) that became stale; rewritten at ship to describe the current behaviour.
- Plan precision: sufficient — the self-critique anticipated the unreachable SFT-01 "gravity if shorter" branch and the pre-update level rule (AC-06.4).
