# keyboard-input

## Status
to-ship

## Branch
test-before-demo

## Worktree path
none

## Goal
Implémente `specs/03-input-handling.md` : correspondance des touches par `KeyboardEvent.code` (QWERTY/AZERTY), file d'appuis appliquée avant la gravité (INP-01..05, INP-07), répétition gérée par le jeu avec DAS 170 ms / ARR 50 ms en temps injecté (DAS-01..06). La logique DAS/ARR est pure et testable ; l'écoute DOM est une couche fine. INP-06 dépend des états de l'application (task `game-over-and-restart`) : ici on se limite à un indicateur « partie en cours » (`!state.gameOver`, une fois la partie démarrée), complété ensuite.

Plan task: `.scratch/plan/task-keyboard-input.md` (status owned by the orchestrator — do not modify).

## Acceptance Tests
Each test cites its AC id and rule IDs (team-practices). Time is injected (no real timer, no `setTimeout`/`setInterval`, no `performance.now` in tests). "Press" = a `keydown` with `repeat === false` delivered to the keyboard layer; "N ms elapse" = frames whose elapsed times sum to N, the frame that applies a press counting from the press (see Plan §Timing convention).

- [ ] AC-03.1 — Déplacement immédiat (DAS-01, INP-02) — Given a game in progress (piece far from walls), When `→` (`ArrowRight`) is pressed, Then after the next frame (even with elapsed 0) the active piece is one column to the right, without waiting for any delay.
- [ ] AC-03.2 — Pas de répétition avant le DAS (DAS-02) — Given `→` pressed and held, When 160 ms elapse (in 16 ms slices), Then the piece has moved 1 column in total.
- [ ] AC-03.3 — Répétition après le DAS (DAS-02, DAS-03) — Given `→` pressed and held in an empty board, piece far from the wall, When 220 ms elapse (170 + 1 × 50), Then the piece has moved 3 columns in total (1 immediate + 1 at DAS + 1 after one ARR). Also: at 169 ms → 1, at 170 ms → 2, at 219 ms → 2.
- [ ] AC-03.4 — Indépendance de la fréquence d'image (DAS-03, NFR-04) — Given `→` held for 270 ms, When the time is fed in 16 ms slices (16 × 16 + 14) and, in another game, in 7 ms slices (38 × 7 + 4), Then the number of columns travelled is identical (4). Plus DAS-03 multi-ARR: one 100 ms frame after DAS is charged applies 2 moves.
- [ ] AC-03.5 — Répétition du système ignorée (INP-03) — Given `→` held, When the browser sends `keydown` events with `repeat === true`, Then they cause no extra move (and do not restart the DAS cycle) — but `preventDefault` is still called on them during play (INP-04).
- [ ] AC-03.6 — Aucun appui perdu (INP-02, NFR-02) — Given a piece far from walls, When 3 distinct presses on `→` (press/release ×3) arrive between two frames, Then the piece is 3 columns to the right after the next frame; and queued events are applied in arrival order (e.g. `←` then `→` releases/presses mixed with a rotation).
- [ ] AC-03.7 — Dernière direction prioritaire (DAS-04) — Given `←` held, When `→` is pressed without releasing `←`, Then the piece goes right (immediate move, then DAS/ARR rightwards, no leftward repeat). When `→` is released, it goes left again with a new cycle (immediate move, then DAS 170 ms before repeating).
- [ ] AC-03.8 — Perte de focus (INP-07) — Given `→` held (repeat running), When the window fires `blur`, Then the piece stops moving (no further move however much time elapses); a held `↓` also stops soft drop (`softDropping === false`).
- [ ] AC-03.9 — Pas de défilement de la page (INP-04, NFR-07) — Unit: during play, `keydown` of every mapped game key (arrows, Space, `KeyX`, `KeyZ`, `KeyW`) has `preventDefault` called, including `repeat === true` events; unmapped keys (e.g. `KeyA`, `Tab`, `F5`) and any key while not playing are left untouched. Smoke (Playwright MCP): with a viewport shorter than the page (e.g. 1280 × 400), after Démarrer, pressing `↓` and `Space` leaves `window.scrollY` at 0.
- [ ] AC-03.10 — Rotation non répétée (INP-03, key table) — Given a `T` piece, When `↑` is held for 1 s (with OS `repeat === true` keydowns arriving meanwhile, gravity irrelevant), Then the piece rotated exactly once. Same for `KeyX` (CW), `KeyZ`/`KeyW` (CCW) and `Space` (one hard drop only).

Additional criteria derived from the spec rules (also tested):
- [ ] AT-K1 — Key map (key table, INP-05) — `ArrowLeft`→left, `ArrowRight`→right, `ArrowDown`→soft drop, `ArrowUp`/`KeyX`→rotate CW, `KeyZ`/`KeyW`→rotate CCW, `Space`→hard drop; matching is by `KeyboardEvent.code` (AZERTY `KeyW` = CCW); any other code is ignored (no event queued).
- [ ] AT-K2 — Inputs before gravity (INP-02) — in a frame where a queued action and a gravity tick both apply, the action is applied first (e.g. a `→` press then a tick that locks: the piece locks in the shifted column).
- [ ] AT-K3 — Soft drop wiring (SFT-02, SFT-05) — `↓` press calls `startSoftDrop` once (OS repeats ignored), `↓` release calls `stopSoftDrop`.
- [ ] AT-K4 — Repeat through collision (DAS-05) — holding `→` against a wall/obstacle keeps the repeat running; once the obstacle disappears (e.g. after a rotation frees the path) the piece resumes moving at the ARR rhythm without a new DAS.
- [ ] AT-K5 — Repeat across spawn (DAS-06) — holding `→` while the piece locks (hard drop) and a new piece spawns: the new piece keeps moving at the ARR rhythm with no new 170 ms DAS.
- [ ] AT-K6 — Not playing (INP-06 partial) — when `state.gameOver` is true, queued presses and repeats change nothing in the game state (movement included, which the core does not block); held keys are still tracked.
- [ ] AT-K7 — Wiring smoke (Playwright MCP) — after Démarrer, `→` moves the piece right on the canvas and holding it moves it to the right wall; no console error.

## Plan

### Context & constraints read
- shared-context.md: empty (no contract/constraint/decision from other branches).
- Core (shipped): `moveLeft/moveRight/rotateClockwise/rotateCounterClockwise` (refusal returns same reference, never blocked by `gameOver`), `tick/startSoftDrop/stopSoftDrop/hardDrop` (blocked by `gameOver`). Loop: `startGameLoop<S>({ initialState, update(state, elapsedMs), render, requestFrame, now })`, delta already capped at 100 ms (INP-08 / NFR-06 is satisfied by `clampFrameDelta`; nothing to add, the input frame receives the capped delta).
- Browser layers are tested without jsdom (node env, structural types, fake objects). `src/main.ts` is wiring only, covered by Playwright smoke.

### Architecture
Two pieces in `src/input/` (browser layer folder, as per team-practices "src/input/ (keyboard → actions)"):
1. **Pure input logic** (`src/input/input-frame.ts`, no DOM, no real time): consumes a list of queued input events plus the elapsed time and returns the new `{ game, input }`.
2. **Thin DOM layer** (`src/input/keyboard.ts`): listens to `keydown` / `keyup` / `blur`, filters & maps, calls `preventDefault`, pushes events into a queue drained by the loop each frame.

The game `GameState` is NOT extended: key repeat state lives in a separate `InputState` (keeps the core free of input concerns; `softDropping` stays the only key-ish field because it is gravity state).

### Step 1 — Key map (`src/input/key-map.ts` + test, AT-K1)
- `export type GameAction = 'left' | 'right' | 'softDrop' | 'rotateClockwise' | 'rotateCounterClockwise' | 'hardDrop'`.
- `export function actionForCode(code: string): GameAction | null` backed by one `const KEY_BINDINGS: Readonly<Record<string, GameAction>>` (`ArrowLeft`, `ArrowRight`, `ArrowDown`, `ArrowUp`, `KeyX`, `KeyZ`, `KeyW`, `Space`). Use `Object.hasOwn` (avoid `toString`/`__proto__` prototype hits).
- `Enter` (start / replay, out of game) is NOT bound here: it only makes sense with the app states of task `game-over-and-restart` (the Démarrer button covers start today). Documented as deferred.

### Step 2 — Pure input frame (`src/input/input-frame.ts` + test)
Types:
- `export type InputEvent = { readonly kind: 'press' | 'release'; readonly action: GameAction } | { readonly kind: 'releaseAll' }`.
- `export type Direction = 'left' | 'right'`.
- `export type InputState = { readonly held: readonly GameAction[]; readonly repeatElapsed: number; readonly repeatCharged: boolean }`
  - `held`: actions currently held, in press order (INP-01 set; order gives DAS-04 "last pressed wins": active direction = last `left`/`right` in `held`).
  - `repeatElapsed`: ms accumulated for the active direction since its last move (DAS phase then ARR phase).
  - `repeatCharged`: false during the DAS phase, true once the DAS has fired (ARR phase).
- `export const DAS_MS = 170`, `export const ARR_MS = 50` (named constants, spec "Paramètres").
- `export const initialInputState: InputState`.

`export function applyInputFrame(game: GameState, input: InputState, events: readonly InputEvent[], elapsedMs: number, random: RandomGenerator): { game: GameState; input: InputState }`:
1. Process `events` in arrival order (INP-02):
   - `press X` where X already in `held` → ignored (defensive duplicate guard; OS repeats are already filtered in the DOM layer, INP-03).
   - `press left|right` → append to `held`, apply the move immediately (DAS-01), reset `repeatElapsed = 0`, `repeatCharged = false`.
   - `press rotateClockwise|rotateCounterClockwise|hardDrop` → append to `held`, apply once (INP-03 / key table: never repeated).
   - `press softDrop` → append, `startSoftDrop(game, random)`.
   - `release X` (not held → ignored) → remove from `held`; if X was the active direction and the other direction is still held → new cycle for it: immediate move + reset DAS (DAS-04). If X is `softDrop` → `stopSoftDrop`.
   - `releaseAll` (blur, INP-07) → `held = []`, reset repeat, `stopSoftDrop`.
2. Advance the repeat of the active direction (if any) with `elapsedMs` (DAS-02/03): `repeatElapsed += elapsedMs`; if not charged and `repeatElapsed >= DAS_MS` → one move, `repeatElapsed -= DAS_MS`, charged; then `while (repeatElapsed >= ARR_MS)` → one move, `repeatElapsed -= ARR_MS`. Moves refused by collision still consume time and keep the repeat (DAS-05). Repeat state is independent of the piece, so it carries over a spawn (DAS-06).
3. Return `{ game, input }`. Gravity is NOT applied here.

`export function updateFrame(frame: { game; input }, events, elapsedMs, random): { game; input }` = `applyInputFrame(...)` then `tick(game, elapsedMs, random)` — the single place encoding "inputs before gravity" (INP-02, AT-K2). `main.ts` passes it to the loop's `update`.

Not playing (INP-06 partial, AT-K6): if `game.gameOver`, events still update `held` (so key state stays truthful) but no game action and no repeat move is applied (movement is not blocked by the core, so the guard must live here). Implement with a single `playing` check at the top of the action-application helper, not scattered.

#### Timing convention (decision, to test explicitly)
A press is applied at the start of the next frame, and that frame's elapsed time counts towards its DAS (the key was pressed during that interval). Safe because DAS 170 ms > frame cap 100 ms: the frame that applies a press can never also trigger its first repeat. This makes "press then N ms elapse" in the ACs map directly onto "events + frames summing to N" and keeps AC-03.4 exact (270 ms → 4 columns at both 60 Hz and 144 Hz). The same convention applies to a DAS-04 new cycle started by a release.
Within one frame, if several events touch the active direction, only the last cycle state matters (e.g. 3 presses/releases of `→` → 3 immediate moves; repeat afterwards only if `→` is still held at the end of the event list).

### Step 3 — DOM keyboard layer (`src/input/keyboard.ts` + test, AC-03.5, AC-03.8, AC-03.9)
- Structural types (no jsdom): `type KeyEventLike = Pick<KeyboardEvent, 'code' | 'repeat' | 'preventDefault'>`; `type KeyboardTarget = { addEventListener(type: 'keydown' | 'keyup', l: (e: KeyEventLike) => void): void; addEventListener(type: 'blur', l: () => void): void }` (adjust the typing so `window` is assignable; if overloads fight TS, use a narrow `addEventListener(type: string, listener: (event: KeyEventLike) => void)` signature checked with `window` in `main.ts` via `npm run typecheck`).
- `export function listenToKeyboard(target: KeyboardTarget, isPlaying: () => boolean): { drain(): InputEvent[] }`:
  - `keydown`: `action = actionForCode(e.code)`; unmapped → return (INP-05). If `isPlaying()` → `e.preventDefault()` (INP-04; done BEFORE the repeat filter so OS repeats of `↓`/Space do not scroll either). If `e.repeat` → return (INP-03). Push `{ kind: 'press', action }`.
  - `keyup`: mapped → push `{ kind: 'release', action }` (no preventDefault needed).
  - `blur` → push `{ kind: 'releaseAll' }` (INP-07).
  - `drain()` returns the queued events and empties the queue (one mutable array, the only mutable state, owned by this closure).
- No `detach` (YAGNI: one game per page load today; restart task will add it if needed).
- Events are queued even when not playing; `applyInputFrame` decides (single INP-06 point). preventDefault is gated by `isPlaying` so the page behaves normally outside a game (INP-04 "pendant une partie").

### Step 4 — Wiring (`src/main.ts`, `src/input/index.ts`)
- `src/input/index.ts`: barrel `export * from './key-map'`, `'./input-frame'`, `'./keyboard'` (replaces the `export {}` placeholder).
- In the Démarrer click handler: create the game, `const keyboard = listenToKeyboard(window, () => !frame.game.gameOver)` — the loop owns the state, so keep a `let current` reference updated in `update` (or `render`) for the `isPlaying` closure; loop state type becomes `{ game: GameState; input: InputState }`; `update: (frame, elapsedMs) => updateFrame(frame, keyboard.drain(), elapsedMs, random)`; `render: ({ game }) => { renderBoard(ctx, game); hud(game) }`.
- Focus: after click the Démarrer button keeps focus and is disabled; Space `keydown` is `preventDefault`-ed during play, so it cannot re-activate the button. Verify in smoke (AC-03.9) and, if Chrome still activates it via keyup, blur the button after click (`startButton.blur()`).

### Step 5 — Tests (TDD order: write failing tests first per step)
- `src/input/key-map.test.ts` (AT-K1).
- `src/input/input-frame.test.ts`: AC-03.1/.2/.3/.4/.6/.7/.10, AT-K2..K6, multi-ARR in one frame, release of non-active direction keeps the active repeat, release of a non-held key ignored, duplicate press ignored. Helper: a small driver `held → frames(slices)` with `sequenceRandom` and a fixed board/piece (`boardFromGrid`, an `O` or `T` placed at column 0..3 so 4 moves fit; long gravity interval: level 1 = 1000 ms, keep total elapsed < 1000 ms or assert only `active.x`). Assert piece `x` (the core keeps `y`/gravity separate).
- `src/input/keyboard.test.ts`: fake target recording listeners, fake events with a `preventDefault` spy (counter) — AC-03.5 (repeat filtered, preventDefault still called), AC-03.8 (blur → releaseAll), AC-03.9 unit part, INP-05, drain empties queue, keyup mapping.
- Keep core purity test untouched (input logic is outside `src/core/`); still make `input-frame.ts` free of DOM/time APIs (it imports only from `../core` and `./key-map`).

### Step 6 — Verify
- `npm test`, `npm run typecheck`, `npm run build` all green.
- Playwright MCP smoke (AT-K7 + AC-03.9 page-scroll part): `npm run dev` in background (orchestrator pre-authorised in previous tasks — reuse that convention, read the real URL from Vite output), viewport 1280 × 400 so the page scrolls, click Démarrer, press `→` and check the piece moved right (canvas pixel probe as in game-loop smoke), hold `→` (keyboard.down → wait ~600 ms → up) and check the piece reached the right wall, press `↓`/`Space` and check `window.scrollY === 0`, no console error. Stop the dev server (kill the port listener), close the browser, remove `.playwright-mcp/`; do not stage screenshots.
- Stage all created/modified files outside `.scratch/` and check `git status --porcelain` before `to-validate` (project rule). Do not touch the `.scratch/plan/` user edits.

### Self-critique (corrections already integrated above)
- **Assumption — timing convention**: counting the press frame's elapsed time towards DAS overestimates by ≤ 1 frame; the opposite convention would underestimate and make AC-03.3 "220 ms → 3" fail in sliced feeding. Chosen convention is documented and both boundaries (169/170, 219/220 ms) are tested so validate can check it unambiguously.
- **Edge — preventDefault on OS repeats**: filtering `repeat` before `preventDefault` would let a held `↓` scroll the page via OS repeats → preventDefault placed before the repeat filter, tested.
- **Edge — focus on Démarrer button**: Space could activate the focused button → covered by preventDefault + smoke check, fallback `blur()`.
- **Edge — DAS-04 with three-way sequences** (`←` held, `→` pressed, `←` released while `→` active): releasing the non-active direction must not restart anything → explicit test.
- **Edge — releaseAll while soft-dropping**: must call `stopSoftDrop` (INP-07 + SFT-05) → in AC-03.8.
- **Edge — gameOver**: the core does not block moves/rotations when `gameOver` → guard in `applyInputFrame` (AT-K6); no change to the core (out of scope, keeps movement.ts contract).
- **Edge — lock during repeat**: repeat moves happen before `tick` in the same frame, so a repeat move never applies to the next piece in the frame where it spawned by gravity; DAS-06 continuation is verified across frames (AT-K5).
- **Edge — `Object.hasOwn`** for the key map so codes like `toString`/`constructor` are not "mapped".
- **Vague step made concrete**: `KeyboardTarget` typing vs `window` — fallback signature defined; typecheck (`npm run typecheck`) is the arbiter.
- **Risk — 100 ms cap + ARR**: at most 2 ARR moves per frame; tested (multi-ARR) and harmless.
- **Out of scope (documented)**: `Enter` (start/replay) and the full INP-06 app states (home / game over / initials entry) → task `game-over-and-restart` / high-scores; INP-08 already implemented in the loop (no duplicate cap in input code, DRY).
- **Durable decisions to migrate at ship** (team-practices Source layout / Core domain model): `InputState` separate from `GameState`; `updateFrame` as the single "inputs before gravity" point; DOM layer = filter/map/preventDefault/queue only; timing convention.

## Progress
