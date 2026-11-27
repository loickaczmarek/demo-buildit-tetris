# game-over-and-restart

## Status
to-ship

## Branch
test-before-demo

## Worktree path
none

## Goal
Implémente `specs/08-game-over-restart.md` : machine d'états ACCUEIL → EN JEU → GAME OVER (`specs/00-overview.md` §5), écran d'accueil (GAM-01, top 10 affiché vide tant que `high-score-table` n'est pas livrée), réinitialisation complète (GAM-02, GAM-08), détection de fin à l'apparition (GAM-03, GAM-04, SPN-04), écran GAME OVER (GAM-05), Rejouer / Accueil (GAM-07). Complète INP-06 (touches de jeu inactives hors EN JEU). Le point d'insertion de la saisie des initiales (GAM-06) est prévu mais implémenté dans `initials-entry`.

Also left to this task by task 8 (keyboard-input): `Entrée` to start / replay, and the full INP-06 rule. Restart must reset everything cleanly (core state, input state, loop) — no duplicate rAF loops, no duplicate keyboard listeners.

Starting point: pure core in `src/core/` (SPN-04 game over on spawn collision exists in `spawnNextPiece`; `tick` / `startSoftDrop` / `hardDrop` are no-ops once `gameOver`); `src/loop/` (`startGameLoop`, never stops), `src/render/` (board, HUD, next preview), `src/input/` (key map by `KeyboardEvent.code`, `InputState` with DAS/ARR, `updateFrame`, `perform()` = single game-over guard); `src/main.ts` wires a "Démarrer" button that starts one game per page load and never removes listeners.

## Acceptance Tests
Details in `specs/08-game-over-restart.md`. Each test cites its rule IDs.

- **AC-08.1 — Écran d'accueil (GAM-01)** — Given the page has just loaded, Then the ACCUEIL screen is shown (game name, key reminder, top 10 — empty for now —, invitation to press `Entrée` or click « Jouer ») and no piece falls.
- **AC-08.2 — Démarrage (GAM-02)** — Given ACCUEIL, When `Entrée` is pressed, Then a game starts with an empty board, score 0, lines 0, level 1, one active piece and one next piece (RNG-03: two fresh draws).
- **AC-08.3 — Fin de partie (GAM-03, GAM-04)** — Given a board where cell `(4,1)` is occupied and a generator whose next piece is `T`, When the active piece locks without clearing a line, Then the game goes to GAME OVER and cell `(4,1)` is unchanged (the piece that could not spawn is not merged into the board).
- **AC-08.4 — Zone libérée par une ligne (GAM-03, LCK-03)** — Given a lock that completes a line whose removal frees the spawn zone, When the next piece spawns, Then the game continues.
- **AC-08.5 — Commandes inactives après la fin (GAM-04, INP-06)** — Given the GAME OVER screen, When arrows or `Espace` are pressed, Then nothing changes in the board (nor the active piece, nor score).
- **AC-08.6 — Rejouer (GAM-07, GAM-08)** — Given GAME OVER with score 4 200, not qualifying for top 10, When « Rejouer » is clicked, Then a new game starts with an empty board and score 0 (and nothing else carried over: lines 0, level 1, fresh input state).

## Plan

### Design overview
- **One rAF loop and one set of listeners for the whole page lifetime.** `main.ts` starts `startGameLoop` once at load and registers keyboard + button listeners once. Starting / restarting a game only replaces the loop *state*; it never starts a loop or adds a listener. This removes the duplicate-loop / duplicate-listener risk by construction, so `startGameLoop` needs no stop API (YAGNI).
- **Pure application state machine** in a new folder `src/app/` (browser-free, testable in `node` like the core, but allowed to import `src/input/` types because the app state contains a `Frame`). `src/core/` stays unaware of screens (its `gameOver` flag stays the single source of "lost").
- **Commands, not callbacks:** `Entrée` and the buttons « Jouer » / « Rejouer » / « Accueil » enqueue an `AppCommand` (`'start' | 'home'`) drained by the loop each frame, exactly like key events (INP-02 ordering stays in one place).

### Step 1 — App state machine (`src/app/app-state.ts`, + `src/app/index.ts` barrel) — TDD
- Types:
  - `AppCommand = 'start' | 'home'`
  - `AppState = { readonly screen: 'home' } | { readonly screen: 'playing' | 'gameOver'; readonly frame: Frame }`
  - `initialAppState: AppState = { screen: 'home' }` (GAM-01: no game exists, so nothing can fall).
- `newGame(random): AppState` → `{ screen: 'playing', frame: { game: startGame(random), input: initialInputState } }` — the single GAM-02 / GAM-08 reset point (core state + input state; `gravityElapsed` 0 and `softDropping` false come from `startGame`).
- `applyCommand(state, command, random)`:
  - `'start'` from `home` or `gameOver` → `newGame(random)`; from `playing` → same state reference (Enter during play has no effect; also collapses a duplicate start in the same frame — e.g. Enter on a focused button firing both keydown and click).
  - `'home'` from `gameOver` → `initialAppState`; from `home` / `playing` → same reference (no « Accueil » during play).
- `updateApp(state, commands, events, elapsedMs, random): AppState`:
  1. reduce `commands` in order through `applyCommand`;
  2. if `screen !== 'playing'` → return (INP-06: game events of this frame are discarded; no gravity on home / game over — AC-08.1, AC-08.5);
  3. else `frame = updateFrame(frame, events, elapsedMs, random)`; `screen = frame.game.gameOver ? 'gameOver' : 'playing'` (GAM-03 transition derived from the core flag — never a second source of truth).
  - Note: events of the frame in which a `start` command was applied are fed to the new game. Decision: discard them too when the frame *started* outside `playing` (compare screen before step 1), so a key held / pressed on the home screen never leaks into the new game. Test it.
- Tests (`src/app/app-state.test.ts`, cite rule IDs, `sequenceRandom` from `src/core/test-helpers.ts`):
  - AC-08.1 (GAM-01): `initialAppState.screen === 'home'`; `updateApp(home, [], [], 100, random)` repeated → still `home`, random never called (no piece drawn / falling).
  - AC-08.2 (GAM-02, RNG-03): home + `['start']` → `playing`, board empty (`createEmptyBoard()` equality), score 0, lines 0, level 1, active = spawn of 1st draw, next = 2nd draw; `input` equals `initialInputState`.
  - AC-08.5 (GAM-04, INP-06): gameOver state + press events for `left`, `right`, `softDrop`, `rotateClockwise`, `hardDrop` (arrows + Space) and 1000 ms → returned state `toBe` the input (game, board, active, score unchanged).
  - AC-08.6 (GAM-07, GAM-08): gameOver state built from a played-looking game (`score: 4200`, `lines: 30`, `level: 4`, non-empty board, `softDropping: true`, input with held keys / charged repeat) + `['start']` → `playing`, `toEqual(newGame(sameSeqRandom))`: empty board, score 0, lines 0, level 1, `initialInputState`.
  - GAM-07 « Accueil »: gameOver + `['home']` → `home`; `'home'` during `playing` ignored (same ref); `'start'` during `playing` ignored (same ref); `['start','start']` from home draws only two pieces.
  - GAM-03 transition: playing frame whose lock tops out (fixture via `boardFromGrid`) → `screen === 'gameOver'` in the same update.
  - INP-06 leak guard: home + `['start']` + `[{kind:'press', action:'left'}]` → new game's active piece at spawn x, `input` initial.

### Step 2 — Core acceptance tests (no core code change expected) — TDD
- In `src/core/lock.test.ts` add a `describe('AC-08.3 / AC-08.4 …')` block:
  - **AC-08.3 (GAM-03, GAM-04, SPN-04):** `boardFromGrid` with `(4,1)` occupied (and nothing that completes a line), an active piece resting elsewhere (e.g. `O` on the floor), `sequenceRandom` so that `state.next = 'T'` (T spawns at `x:3,y:0`, blocks `(4,0),(3,1),(4,1),(5,1)` → overlaps `(4,1)`). `lockPiece` → `gameOver === true`; `board[1][4]` unchanged (`FIXTURE_OCCUPIED`), and none of the T spawn cells `(4,0),(3,1),(5,1)` became occupied (GAM-04: the failed piece is not merged).
  - **AC-08.4 (GAM-03, LCK-03):** row 1 = `###....###` and row 0 empty, with the rows below arranged so that **without** the clear the next piece would overlap (a control test proves the fixture is meaningful); active `I` horizontal at `x:3, y:0` (rotation 0 blocks on row 1 → `(3..6,1)`) completes row 1; `lockPiece` → `linesCleared` effect visible (`lines === 1`), `gameOver === false`, next `T` spawned. Control: same fixture with row 1 = `##.....###` (not complete) → `gameOver === true`.
  - Note: existing tests `game.test.ts:82` (SPN-04) and `lock.test.ts:37` already cover the mechanism; these new tests are the AC-tagged versions with the exact spec fixtures. If a fixture turns out identical to an existing test, extend the existing test with the AC tag rather than duplicating (DRY).
- Renderer GAM-04/GAM-05 visual: `renderBoard` must **not** draw the active piece when `state.gameOver` (otherwise the piece that "is not added" visibly overlaps the stack). Test in `src/render/board-renderer.test.ts` with the existing fake context: gameOver state → no `fillRect` with the active piece's colour at its block coordinates.

### Step 3 — Keyboard: Enter → start (`src/input/keyboard.ts`) — TDD
- Extend `listenToKeyboard(target, isPlaying)` → add an `onStart: () => void` option *or* (preferred, keeps the module thin and its contract unchanged) a separate exported `listenToStartKey(target, onStart)`: on `keydown` with `code === 'Enter' || code === 'NumpadEnter'` and `!event.repeat`, call `onStart()`. No `preventDefault` (Enter has no scroll default; a focused button's native Enter→click is collapsed by Step 1's same-frame idempotence).
- Do **not** add Enter to `KEY_BINDINGS`: it is not a `GameAction` and must stay outside INP-05/INP-06 game keys.
- Tests in `src/input/keyboard.test.ts` (fake target): Enter → one call; NumpadEnter → one call; `repeat: true` → no call; other keys → no call.
- `listenToKeyboard`'s `isPlaying` is now `() => app.screen === 'playing'` (INP-04 preventDefault only during EN JEU — already tested at module level; no change to the module).
- INP-06 full rule = Step 1 `updateApp` discarding events outside `playing` + existing `perform()` guard (kept: it covers the frame in which the game is lost, where remaining events still reach `applyInputFrame`). Update the `perform()` comment from "(partial)" to state that it guards the top-out frame while `updateApp` guards the other screens.

### Step 4 — Screens rendering (`src/render/screens.ts`) — TDD
- Structural types (no jsdom, as per team practices): `ScreenElements = { home: { hidden: boolean }, gameOver: { hidden: boolean }, finalScore: HudText, finalLevel: HudText, finalLines: HudText }`.
- `createScreens(elements): (state: AppState-like) => void` — sets `home.hidden = screen !== 'home'`, `gameOver.hidden = screen !== 'gameOver'`; when the screen becomes `gameOver`, writes final score / level / lines (GAM-05). Writes only on screen change (same spirit as HUD-01). To avoid `src/render` importing `src/app`, type the parameter structurally: `{ screen: 'home' | 'playing' | 'gameOver'; frame?: { game: Pick<GameState,'score'|'level'|'lines'> } }` or pass `(screen, game | null)` — build picks the simplest that typechecks; no cross-layer cycle (`app` → `input` → `core`; `render` → `core` only).
- Tests (`src/render/screens.test.ts`): home → home visible, game over hidden; playing → both hidden; gameOver with score 4200 / level 4 / lines 30 → game over visible, texts `'4200'`, `'4'`, `'30'`; repeated identical state → no rewrite.

### Step 5 — DOM & wiring (`index.html`, `src/style.css`, `src/main.ts`)
- `index.html`:
  - Remove the `#start` « Démarrer » button.
  - `#home` overlay over the board area: title « Blockfall », key reminder (← → déplacer, ↓ chute douce, ↑ / X rotation horaire, Z / W rotation anti-horaire, Espace chute instantanée — from `specs/03-input-handling.md`), « Top 10 » section with an empty `<ol id="high-scores">` + « Aucun score » placeholder (filled by `high-score-table`), text « Appuyez sur Entrée ou » + `<button id="play">Jouer</button>`.
  - `#game-over` overlay (hidden by default): « GAME OVER », final score / level / lines (`#final-score`, `#final-level`, `#final-lines`), an empty `<div id="initials-slot"></div>` placed **before** the buttons (GAM-06 insertion point, filled by `initials-entry`), `<button id="replay">Rejouer</button>` and `<button id="to-home">Accueil</button>`.
  - The board canvas stays visible behind the game-over overlay (GAM-05): overlays are positioned over a wrapper around `#board` with a semi-transparent background.
- `src/style.css`: wrapper `position: relative`; overlays `position: absolute; inset: 0`, semi-transparent background, centred column; `[hidden] { display: none }` must win over overlay `display` (use `.overlay:not([hidden])` for the flex display, or an explicit `[hidden]` rule) — classic pitfall.
- `src/main.ts` (pure wiring, covered by Playwright only):
  - `const random = Math.random` (RNG-02, created once).
  - `let app: AppState = initialAppState`; `let commands: AppCommand[] = []`.
  - Listeners registered **once** at module top level: `listenToKeyboard(window, () => app.screen === 'playing')`, `listenToStartKey(window, () => commands.push('start'))`, `#play` / `#replay` click → `'start'`, `#to-home` click → `'home'`.
  - `startGameLoop` called **once** with `initialState: app`, `update: (state, dt) => { const queued = commands; commands = []; return (app = updateApp(state, queued, keyboard.drain(), dt, random)) }`, `render`: draw board from `app.frame.game` when present, else an empty board (home: render a blank board — use `createEmptyBoard()` with no active piece, or skip `renderBoard` and clear; build picks: simplest is a module-level blank render on home), next preview cleared on home, HUD, `screens(app)`.
  - Keyboard events are drained every frame on every screen (so nothing accumulates on home / game over).
  - Home board render: `renderBoard` requires an `active` piece; avoid inventing a fake piece — add a tiny `clearBoard(ctx)`-style path or render background/grid only. Decide in build; keep it in `src/render/board-renderer.ts` and test it (no piece drawn).

### Step 6 — Verification
- `npm test`, `npm run typecheck`, `npm run build`.
- `src/core/architecture.test.ts` still passes (core untouched except tests; `src/app/` is not core — check whether the architecture test's layer list must learn about `src/app/` so that core may not import it).
- Playwright MCP smoke (dev server, read URL from `npm run dev` output; ask/confirm the front is running per global rules — in non-interactive mode, start it in background and kill the port listener after): load → ACCUEIL visible, board empty for ~1 s (AC-08.1); press Enter → game starts, HUD 0/1/0 (AC-08.2); press Space repeatedly until GAME OVER → overlay with final score, board visible behind (GAM-05); press arrows/Space → screenshot identical (AC-08.5); click « Rejouer » → new game, score 0 (AC-08.6); repeat restart 3× then measure that a piece falls one row per ~1000 ms at level 1 (no doubled loop speed) and that one Space press moves one piece (no doubled listeners); click « Accueil » → home. No console errors.
- Before `to-validate`: stage every created/modified file outside `.scratch/` and check `git status --porcelain`; do **not** stage the user's uncommitted `.scratch/plan/*` edits nor `.scratch/game-loop-and-rendering-smoke.png`.

### Self-critique (applied to the plan above)
- *Assumption "restart = new loop"* was the risky path (duplicate rAF / listeners); replaced by a single page-lifetime loop and command queue → no stop/unsubscribe API needed. Validate must check `main.ts` calls `startGameLoop` and every `addEventListener` exactly once at top level.
- *Double start* (focused button + Enter both firing) → handled by `'start'` being a no-op while `playing` (tested).
- *Event leak across games* (keys pressed on home/game over, or in the starting frame) → discarded; new game gets `initialInputState` (tested). A key physically held across the restart produces a later `release` of a non-held action, which `heldAfter` already ignores → no crash; the held arrow does not auto-move until re-pressed (acceptable, noted).
- *Top-out frame*: events after the lock that ends the game in the same frame still go through `applyInputFrame`; `perform()` guard stays (do not remove it as "redundant").
- *GAM-04 visual*: the core already never merges the failed piece, but the renderer would draw it overlapping → explicit renderer change + test.
- *`[hidden]` vs CSS display* pitfall called out (Step 5).
- *Layer boundaries*: `src/app/` is new; record it in shared-context "Decisions & Conventions" during build and migrate to `team-practices.md` (Source layout) at ship. `render` must not import `app` (structural typing).
- *GAM-06*: only the empty `#initials-slot` before the buttons and a comment; no qualification logic, no state field (YAGNI) — `initials-entry` will add a game-over sub-phase that blocks `'start'`/Enter until entry is done.
- *Top 10 on home*: static empty list only; no storage access (that is `high-score-table`).
- *AC-08.6 "sans qualification"*: no qualification logic exists yet, so any score behaves as non-qualifying; test simply uses 4200.
- *Enter codes*: both `Enter` and `NumpadEnter`.
- *Default chosen non-interactively*: worktree = no, branch kept on `test-before-demo` (user requirement).

## Progress

## Retro
- **What slowed the loop:** nothing blocking. The one gap validation found (non-blocking): after « Accueil », the side HUD keeps showing the last game's score / level / lines on the home screen until the next game starts. The plan said "HUD" on home without saying what it should show.
- **Would a configuration have prevented it:** no durable rule is missing. This is a screen-specific display choice that spec 08 leaves open. It is left to a follow-up (reset or hide the HUD on home, e.g. alongside `high-score-table`).
- **Was the plan precise enough:** yes for the state machine, the reset and the single loop / listeners (validated as planned). It was less precise on what each screen renders outside the overlays (HUD on home). Future screen tasks should state every visible zone per screen.
- **Config updates:** decisions migrated to `.buildit/guidelines/team-practices.md` (Source layout: `src/app/`, screens, single loop / listeners, null renders; INP-06 two guards; `listenToStartKey`).
