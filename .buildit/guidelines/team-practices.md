# Team Practices

> Reference: `specs/` (functional specifications of Blockfall — merged below where relevant)

## TDD
- Write tests before implementation
- Tests must fail for the right reasons before implementing
- Re-run tests after each significant file modification
- Test runner: Vitest (`npm test` → `vitest run`)
- Game core tests are pure and deterministic: inject the random generator and the elapsed time, never rely on `Math.random`, `Date.now`, `performance.now` or real timers
- Each test (or `describe` block) cites the rule IDs it covers from the specs (e.g. `MOV-03`, `NFR-02`)
- Board fixtures use the spec grid notation, one string per row: `.` = empty, `#` = occupied cell, a letter (`T`, `I`…) = block of the active piece
- Build board fixtures with `boardFromGrid(rows)` (`src/core/test-helpers.ts`): rows are top-aligned (missing rows empty), `#` → `FIXTURE_OCCUPIED`, piece letters → empty (the active piece is described by its own `ActivePiece` value), malformed rows throw so fixture typos fail loudly; assert piece positions with `sortedBlocks(piece)` (`[x, y]` pairs sorted by `y` then `x`)
- Coordinates: `(x, y)`, `x` = column 0 (left) → 9 (right), `y` = row 0 (top) → 19 (bottom)
- SFT-01 `Math.min(50, gravity)`: SPD-01 floors gravity at 100 ms, so the "gravity if shorter" branch is unreachable through the public API; only "50 ms wins at the fastest gravity" is tested (level 17, `src/core/score.test.ts`) — keep the `Math.min` (literal SFT-01) but add no test hook or export for the unreachable side (YAGNI)

## Source layout
- `src/core/`: pure game core (no DOM, no real time, no global random, no import outside `src/core/`, no bare package import)
- One folder per browser layer: `src/input/` (keyboard → actions), `src/loop/` (rAF loop), `src/render/` (Canvas 2D), `src/storage/` (`localStorage`); browser entry `src/main.ts`
- `src/app/` is the pure application layer (screen state machine, `app-state.ts` + barrel `index.ts`): browser-free and tested in `node` like the core, it may import `src/core/` and `src/input/` (its state holds a `Frame`); `src/render/` never imports `src/app/` (it takes structural types such as `ScreenState`), and `src/core/` stays unaware of screens (`game.gameOver` is the single source of "lost")
- Screens: `AppState = { screen: 'home' } | { screen: 'playing'; frame: Frame } | { screen: 'gameOver'; frame: Frame; entry: InitialsEntry | null }`, `initialAppState` = home (GAM-01). `updateApp(state, commands, events, elapsedMs, random)` applies `AppCommand`s (`'start' | 'home' | 'erase' | 'skip' | { letter }`) first, runs `updateFrame` only when the frame **started** in `playing` (keys pressed on home / game over never leak into a new game), and derives `gameOver` from `game.gameOver`. `newGame(random)` is the single GAM-02 / GAM-08 reset point (core + input state). `'start'` while playing and `'home'` outside game over return the same reference (collapses a duplicate start in one frame, e.g. Enter on a focused button)
- `main.ts` starts **one** rAF loop and registers every listener **once**, at top level: start / replay / home only replace the loop state through a command queue drained each frame like key events, so `startGameLoop` needs no stop API and restarts can never duplicate loops or listeners
- `renderBoard(ctx, state | null)` / `renderNextPiece(ctx, type | null)`: `null` = no game (home), only the blank well / zone is drawn; `renderBoard` skips the active piece when `gameOver` (GAM-04: the piece that could not spawn is never shown). Screen overlays (`#home`, `#game-over`) toggle via `hidden` from `createScreens` (`src/render/screens.ts`), which writes only on screen change; overlay CSS must not override `[hidden]`
- Task files citing `src/ui/...` map onto these layer folders (no `src/ui/`): the rAF loop lives in `src/loop/game-loop.ts`; palette, board renderer and HUD live in `src/render/` (`palette.ts`, `board-renderer.ts`, `hud.ts` — the DOM HUD is rendering of the state); each layer's `index.ts` is a barrel re-exporting its modules and `main.ts` imports from `./loop` / `./render`
- Piece colours come only from `PIECE_COLORS` / `BOARD_BACKGROUND` / `GRID_COLOR` in `src/render/palette.ts` (the next-piece preview reuses them); canvas size derives from core constants (`CANVAS_WIDTH`/`CANVAS_HEIGHT` = board size × `CELL_SIZE` in `src/render/board-renderer.ts`)
- Next-piece preview: `renderNextPiece(ctx, type)` in `src/render/next-preview.ts` draws on its own `#next` canvas (`PREVIEW_SIZE` 120 px = 5 × `PREVIEW_CELL_SIZE` 24 px), clears the whole zone first (NXT-01), takes blocks from `pieceBlocks` at rotation 0 (NXT-02) and centres the **blocks' extent**, not the PCE-02 bounding box (NXT-03); `main.ts` calls it in `render` right after `renderBoard`, so the preview updates on the lock frame (NXT-04)
- Browser layers are tested without jsdom: depend on minimal structural types (`BoardContext = Pick<CanvasRenderingContext2D, ...>`, `{ textContent }` HUD elements) and inject `requestFrame` / `now`, so tests use fake objects in the `node` environment; `src/main.ts` is pure wiring, covered by the Playwright smoke test only
- Core purity is enforced by two barriers (specs/00-overview.md §7): `tsconfig.core.json` (lib ES2022 only, `types: []`, excludes tests; run by `npm run typecheck`, itself run by `npm run build`) catches DOM leaks at type level; `src/core/architecture.test.ts` catches forbidden identifiers (time, random, storage, timers) and cross-layer imports
- DOM lists show each value once, from one source. If the row text carries the rank (`renderHighScores` in `src/render/high-score-list.ts` writes `${i + 1}. …` into `<li>`s under `<ol id="high-scores">`), the overlay CSS must reset the list markers (`list-style: none; padding: 0`). Otherwise use the `<ol>` marker and leave the rank out of the text, never both. Unit tests use fake elements with no CSS, so they cannot catch a duplicate marker.
- High scores have three layers. Pure ranking rules live in `src/core/high-scores.ts` (`qualifies`, `insertHighScore`, which returns the same reference when nothing changes; the caller supplies the date as a string, so the core has no clock). Persistence lives in `src/storage/high-score-store.ts`: `createHighScoreStore(storage)` takes an injected `KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>` (`null` = memory only), wraps every access in try/catch, and updates memory before `setItem` (STO-04). Malformed data (not JSON, not an array, more than 10 entries, an invalid entry, unsorted) empties the whole table, with no salvage or re-sort (STO-03). `browserStorage()` guards the `localStorage` getter itself. `renderHighScores` in `src/render/high-score-list.ts` builds rows through an injected `createRow` using `textContent` only. It runs at load and after a record, never every frame. `main.ts` records once per game, when the initials entry completes (`completedEntry`, see below); the pure `enteredGameOver(previous, next)` predicate (`src/app/app-state.ts`) only opens the entry.
- Initials entry (GAM-06, INI-*): on `enteredGameOver`, `main.ts` opens the entry with the pure `beginInitialsEntry(next, rankFor(table, score))` (`rankFor` in `src/core/high-scores.ts` shares the private `insertionIndex` with `insertHighScore`, so the displayed rank is always the inserted position; `null` = no qualification → `entry: null`, buttons right away). While `entry.done === false`, `applyCommand` routes every command to `applyEntryCommand` (`src/app/initials-entry.ts`, the only place letters are validated: `/^[a-z]$/i`, uppercased, max 3): `'start'` (Enter) validates a full field and never replays, `'skip'` (Escape) records `???`, `'home'` is ignored. `main.ts` records once, gated by `completedEntry(previous, next)`, then renders the home list and `#game-over-scores` with the new row highlighted (`renderHighScores(..., rank - 1)`). `updateApp` discards the frame's remaining commands once an entry completes, so a same-frame second Enter cannot skip the record. `createInitialsView` (`src/render/initials-view.ts`, structural `InitialsEntryView`) toggles slot / results / buttons and writes only on change.

## Core domain model
- Board is row-major `board[y][x]` with `Cell = PieceType | null` (`null` = empty; an occupied cell keeps its piece type, BRD-02) — `src/core/board.ts`
- Piece shapes live in `PIECE_SHAPES` (`src/core/pieces.ts`), written in the spec string notation (`'.X.'`): the single authoritative source for PCE-02 drawings; `PIECE_TYPES` order `I O T S Z J L` is the draw-index mapping
- `pieceBlocks(piece)` is the only way to get a piece's absolute block coordinates; `collides(board, piece)` (`src/core/game.ts`) is the shared collision check (blocks only, never empty bounding-box cells) — reuse them in movement, lock and preview code instead of re-deriving
- `ActivePiece.rotation` (`Rotation = 0 | 1 | 2 | 3`, clockwise quarter turns from the PCE-02 drawing) is stored instead of a shape matrix; `pieceShape(piece)` derives the current shape from `PIECE_SHAPES` (ROT-01/02 via `rotateShapeClockwise` / `rotateShapeCounterClockwise`)
- Core actions are pure `GameState → GameState` (`src/core/movement.ts`): a refused action (COL-02) returns the input state reference unchanged (checkable with `toBe`); an accepted move/rotation only replaces `active`
- The random generator (`RandomGenerator = () => number` in `[0, 1)`) is passed as an argument to core functions that draw pieces (`startGame(random)`, `spawnNextPiece(state, random)`), never stored in `GameState`: the state stays plain and serialisable and drawing stays an explicit side effect (RNG-02). `src/main.ts` is the only place a real generator is created and injected (`Math.random`, which conforms to `RandomGenerator`; it owns the instance and passes it to `startGame` and to `tick` via the loop's `update`); `createSeededRandom(seed)` (mulberry32) is for reproducible runs/tests; tests inject `sequenceRandom(...types)` from `src/core/test-helpers.ts`
- `GameState` carries `score`, `level`, `lines` (initialised 0 / 1 / 0 by `startGame`, displayed by the HUD; line points/lines/level evolve only at `LCK-03.2` through `applyLineClear`, drop points in `src/core/gravity.ts`), `gravityElapsed` (ms accumulator, GRV-03) and `softDropping` (↓ held); `spawnNextPiece` is the single spawn path and resets `gravityElapsed` to 0 (GRV-04) while keeping `softDropping` (it mirrors the held key) — `src/core/game.ts`
- Lock pipeline: post-lock steps (LCK-03) live as one explicit ordered sequence in `lockPiece` (`src/core/lock.ts`): `mergePiece` → `LCK-03.1` `clearLines` (`src/core/line-clear.ts`, returns `{ board, linesCleared }`) → `LCK-03.2` `applyLineClear` (score/lines/level) → `spawnNextPiece` — never add the steps in callers, and never call `clearLines` outside `lockPiece` (CLR-02)
- CLR-06 transmission is the `linesCleared` return value of `clearLines`, consumed inside `lockPiece` at `LCK-03.2`; `GameState` gets no `lastClear` field until a feature needs it (YAGNI)
- Build empty rows with `createEmptyRow()` (`src/core/board.ts`), shared by `createEmptyBoard` and `clearLines`
- Spec 06 rules live only in `src/core/score.ts`: `LINE_CLEAR_POINTS` (SCO-02), `levelForLines` (LVL-03, the single level formula — `level` is stored in `GameState` but always recomputed from `lines`), `gravityIntervalForLevel` (SPD-01 table, clamped at level 15+ for SPD-02), `applyLineClear` (points use the level **before** the update; 0 line returns the same state reference). Fixtures that set `level` must set a consistent `lines` (e.g. level 3 ↔ lines 20)
- Gravity interval is read only through the private `gravityInterval(state)` in `src/core/gravity.ts`, which delegates to `gravityIntervalForLevel(state.level)`; LVL-04 needs no extra code because `tick` returns at a lock and `spawnNextPiece` resets `gravityElapsed`
- Soft drop is core state: `startSoftDrop` (key-down: resets the counter, one immediate step) / `stopSoftDrop` (key-up) share the gravity accumulator, interval `min(50, gravity)` (soft drop and gravity never stack); the input layer only calls these two. `tick`, `startSoftDrop` and `hardDrop` return the same state reference when `gameOver`
- Input state is kept apart from `GameState`: `InputState` (`held` in press order, so the last `left`/`right` wins for DAS-04; `repeatElapsed`; `repeatCharged`) lives in `src/input/input-frame.ts`, and the loop state is `Frame = { game, input }`. `updateFrame` is the only place that orders inputs before gravity (`applyInputFrame` then `tick`, INP-02). INP-06 has two guards: `updateApp` discards game events on every screen other than `playing`, and `perform()` still guards the top-out frame (events after the lock that ends the game in the same frame), because the core does not block moves when `gameOver` — do not remove it as redundant. `DAS_MS` / `ARR_MS` are the named spec parameters.
- DAS timing convention: the frame that applies a press (or a DAS-04 new cycle started by a release) counts towards its DAS. This is safe because DAS 170 ms > 100 ms frame cap, so the applying frame can never also fire the first repeat. A move refused by collision still uses up its interval and keeps the repeat going (DAS-05). Repeat state does not depend on the piece, so it carries over a spawn (DAS-06).
- The DOM keyboard layer (`src/input/keyboard.ts`, `listenToKeyboard(target, isPlaying)`) does four things only: it maps by `KeyboardEvent.code` (`actionForCode` in `src/input/key-map.ts`, `Object.hasOwn` lookup), calls `preventDefault` during play **before** the OS-repeat filter (so held `↓`/Space never scroll the page), drops `repeat === true` keydowns, and queues `press` / `release` / `releaseAll` (blur, INP-07) events that the loop drains once per frame. Game decisions belong in `applyInputFrame`, never here. `main.ts` passes `isPlaying = () => app.screen === 'playing'`. `Enter` / `NumpadEnter` (non-repeat) is handled separately by `listenToStartKey(target, onStart)`, outside `KEY_BINDINGS` (it is not a `GameAction`). Exception to `code`: `listenToInitialsKeys` (`src/input/initials-keys.ts`) maps by `KeyboardEvent.key` (the typed character, layout-aware for AZERTY), only while an entry is open; it skips OS repeats and Ctrl / Meta / Alt combos, forwards single characters as `{ letter }` plus `Backspace` → `'erase'`, `Escape` → `'skip'`, and leaves Enter to `listenToStartKey`.
- `tick` applies no frame cap: the loop caps the delta at 100 ms (NFR-06) before calling it — `clampFrameDelta` / `MAX_FRAME_DELTA_MS` in `src/loop/game-loop.ts` is the only capping point (also clamps negative deltas to 0); `startGameLoop<S>({ initialState, update, render, requestFrame, now })` re-registers one rAF callback per frame (never `setInterval`/`setTimeout`) and calls `render` right after `update` in the same frame

## Naming
<!-- Proposed at bootstrap (no code yet) — confirm or adjust at the first ship -->
- Source files: kebab-case `.ts` (e.g. `src/core/board.ts`)
- Tests: co-located, `*.test.ts` next to the tested file
- Domain vocabulary follows the glossary in `specs/00-overview.md` §3 (board, piece, active piece, next piece, lock, gravity tick, soft drop, hard drop, DAS, ARR)

## Review
Mandatory evaluation dimensions:
- Correctness: does the code do what is asked?
- Performance: unnecessary costly operations?
- Security: injection vectors, data exposure?
- Style: project conventions respected?
- Test coverage: edge cases tested?
- Craft principles: DRY, KISS and YAGNI respected? (see craft-principles.md)

Project-specific review checks:
- Responsiveness NFRs (`specs/00-overview.md` §6) respected: no lost input, rAF loop, time-based gravity, frame delta capped at 100 ms
- No browser API (DOM, time, global random, `localStorage`) leaks into the game core

## Commits
Format: type(scope): short description
Types: feat, fix, chore, refactor, test, docs
The commit description explains the WHY, not the what.

## Branches
- feature/YYYY-MM-DD-short-name
- bugfix/YYYY-MM-DD-short-name
- chore/YYYY-MM-DD-short-name

## .scratch/
File name format: DD-MM-YYYY-feature-name.md
Move to .scratch/done/ at the closing commit.

Tracking file sections: Status · Branch · Worktree path · Goal · Acceptance Tests · Plan · Progress · Problems to fix · Last error
Status flow: to-build → building → to-validate → validating → to-ship (to-fix on NO-GO, loops back to building)
Progress: one entry per NO-GO cycle, added by feature-validate; the cycle count is the number of `### NO-GO cycle` headings in Progress (other Progress entries are ignored)
Last error: a phase that stops deliberately records the reason as one line in a `## Last error` section through its Deliberate stop procedure — writers: build (unrelated-files stop, which restores the entry status), validate (status guard, base branch not found), ship (missing `## Branch`, base branch not found, subagent block); each writer replaces any existing section. Clearer: feature-run only, before launching each phase (a standalone phase run may leave a stale line). feature-run reports it instead of "possible subagent failure".
