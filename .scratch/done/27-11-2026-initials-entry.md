# initials-entry

## Status
to-ship

## Branch
test-before-demo

## Worktree path
none

## Goal
Implémente la saisie de `specs/09-high-scores.md` sur l'écran GAME OVER : affichage du rang obtenu (INI-01), 3 lettres A–Z mises en majuscules (INI-02), Entrée / Retour arrière (INI-03), Échap → `???` (INI-04), enregistrement puis tableau avec la ligne mise en évidence et boutons Rejouer / Accueil (INI-05, GAM-06, GAM-07). Pendant la saisie, le clavier sert à la saisie et non au jeu (INI-06). Plan task: `.scratch/plan/task-initials-entry.md` (task 12).

Replaces task 11 decision D1 (qualifying scores auto-saved at game over with interim initials `???`): `src/main.ts` interim block + the matching sentence in `.buildit/guidelines/team-practices.md`.

## Acceptance Tests
- AC-09.7 — Saisie des initiales (INI-02, INI-03): Given la saisie des initiales, When le joueur tape `a`, `1`, `b`, `c`, `d`, puis `Entrée`, Then le champ contient `ABC` (`1` refusé, `d` ignoré car le champ est plein) et l'entrée est enregistrée avec `ABC`
- AC-09.8 — Saisie passée (INI-04): Given la saisie des initiales, When `Échap` est appuyée, Then le score est enregistré avec `???`
- AC-09.5 bout en bout — saisie `ABC` avec un tableau plein (HSC-01, HSC-05): Given un tableau plein dont le plus petit score est 5 000, When une partie se termine avec 12 000 et que le joueur saisit `ABC`, Then le tableau compte toujours 10 entrées, `ABC` / 12 000 est à sa place dans l'ordre décroissant et l'entrée à 5 000 a disparu
- Le rang obtenu est affiché, ex. « Nouveau record : 3ᵉ ! » (INI-01)
- Après validation, la nouvelle ligne est mise en évidence puis Rejouer / Accueil sont proposés (INI-05, GAM-06)

Regression guards (already covered, must stay green): AC-08.6 Rejouer without qualification (Enter / « Rejouer » replay immediately), AC-09.3 / AC-09.4 (no entry proposed), AC-09.11 (memory-only store still works), INP-06 / AC-08.5 (no game key acts outside EN JEU).

## Plan

### Design overview (decisions)
- **D1 — Entry state lives in the pure app layer.** `AppState` game-over variant gains `entry: InitialsEntry | null` with `InitialsEntry = { readonly rank: number; readonly letters: string; readonly done: boolean }`. `null` = no qualification (buttons immediately, AC-08.6 unchanged). `done: false` = typing; `done: true` = recorded, table shown with row `rank` highlighted, buttons shown. `screen: 'playing'` keeps its current shape (type: `{ screen: 'playing'; frame }` | `{ screen: 'gameOver'; frame; entry }`); update existing tests/fixtures (`gameOverState` helper in `app-state.test.ts`) accordingly.
- **D2 — Rank from the core.** Add `rankFor(table, score): number | null` to `src/core/high-scores.ts` (1-based position the entry would take, `null` if `!qualifies`). Refactor `insertHighScore` to share the insertion-index computation with `rankFor` (one private `insertionIndex`), so the displayed rank always equals the inserted position (HSC-03 ties: after equal scores). Highlight index = `rank - 1` (table cannot change between game over and save: single store instance in memory).
- **D3 — Qualification check in `main.ts`, applied purely.** On `enteredGameOver(state, next)`, `main.ts` computes `rankFor(highScores.entries(), score)` and calls pure `beginInitialsEntry(next, rank)` (app layer) → `entry = rank === null ? null : { rank, letters: '', done: false }`. `updateApp` itself sets `entry: null` on the playing→gameOver transition. Interim `???` auto-record block is deleted.
- **D4 — Commands.** Extend `AppCommand` to `'start' | 'home' | 'erase' | 'skip' | { readonly letter: string }`. Semantics in `applyCommand` on game over with `entry.done === false` (INI-06, GAM-06/07):
  - `{ letter }`: append `letter.toUpperCase()` only if it matches `/^[a-z]$/i` and `letters.length < 3` (INI-02; `1` refused, 4th letter ignored) — the pure validation lives here, not in the DOM layer, so AC-09.7 is unit-testable end to end.
  - `'erase'`: drop last letter (no-op on empty → same reference).
  - `'start'` (Enter): if 3 letters → `done: true` (INI-03); else same reference — **never** a replay while typing.
  - `'skip'` (Escape): `letters: '???'`, `done: true` (INI-04), whatever was typed.
  - `'home'`: same reference (buttons are not offered yet, GAM-07 "une fois la saisie terminée").
  - Letter / erase / skip commands on any other screen or once `done` → same reference (no-op).
  - Once `done` (or `entry === null`), `'start'` / `'home'` keep their current behaviour (replay / home).
  - Keep `applyCommand` readable: delegate the entry cases to a small pure helper module `src/app/initials-entry.ts` (`applyEntryCommand(entry, command): InitialsEntry`), re-exported by `src/app/index.ts`.
- **D5 — Recording trigger, robust to same-frame commands.** Pure predicate `completedEntry(previous, next): InitialsEntry | null` (non-null only when previous game-over entry was `done: false` and next is game over with `done: true`). To keep it valid when several commands land in one frame (e.g. typed `A B C Enter` then a second Enter within the same ~16 ms frame), `updateApp` **stops applying the frame's remaining commands once an entry completes** (they are discarded, like INP-06 discards game keys). Unit-test this (`['start','start']` after 3 letters → still game over, done, not a new game).
- **D6 — DOM keyboard for initials.** New `listenToInitialsKeys(target, isEntering, onCommand)` in `src/input/initials-keys.ts` (barrel-exported):
  - Uses `KeyboardEvent.key` (the typed character, layout-aware: AZERTY users type the letter they see), unlike game keys which use `code`. Document this exception next to the `code` comment.
  - Only when `isEntering()` (`main.ts`: `app.screen === 'gameOver' && app.entry?.done === false`).
  - Ignores `event.repeat`, and keys with `ctrlKey` / `metaKey` / `altKey` (so Ctrl+R / Cmd+L shortcuts don't type letters).
  - Single-character `key` → `{ letter: key }` (validation stays in the app layer, D4); `Backspace` → `'erase'`; `Escape` → `'skip'`; `preventDefault()` on these handled keys only. `Enter` is NOT handled here: it already arrives as `'start'` through `listenToStartKey` (one source per key, no double command).
  - `KeyEventLike` must be widened (or a dedicated structural type defined) with `key`, `ctrlKey`, `metaKey`, `altKey`; the existing `KeyboardTarget` fake in tests must keep compiling.
  - Game keyboard (`listenToKeyboard`) needs no change: during game over `isPlaying` is false and `updateApp` discards the events (INP-06; typing `x`/`z`/`w` letters that are also game keys does nothing to the well).
- **D7 — DOM / render.** In `index.html`, fill `#initials-slot` (keep the id) inside the GAME OVER overlay, before the buttons:
  - `<p id="initials-rank" aria-live="polite">` — « Nouveau record : 3ᵉ ! »; `<p id="initials-letters">` showing typed letters padded with `_` (e.g. `A B _`); a short hint « Entrée pour valider · Échap pour passer ».
  - `<ol id="game-over-scores">` (results table, hidden unless `entry.done`).
  - Wrap `#replay` + `#to-home` in `<div id="game-over-actions">` (hidden while `entry.done === false`, GAM-06 / INI-05).
  - No native `<input>`: display-only, driven by the window keydown listener (no focus management, no IME issues). Default chosen non-interactively; noted.
  - New `src/render/initials-view.ts`: `formatRank(rank)` → `1ᵉʳ` for 1, `${n}ᵉ` otherwise (French ordinal, matches the spec's `3ᵉ`); `formatLetters(letters)`; `createInitialsView(elements)` returning `(entry: InitialsEntryView | null) => void` with a **structural** type (render never imports app), toggling `slot.hidden`, `scores.hidden`, `actions.hidden` and writing texts **only on change** (like HUD-01 / `createScreens`). Visibility table: `null` → slot hidden, scores hidden, actions shown; typing → slot shown, scores hidden, actions hidden; done → slot hidden, scores shown, actions shown.
  - Extend `renderHighScores(elements, entries, highlight?: number)`: `createRow(text, highlighted: boolean)`; home list passes no highlight. In `main.ts` the game-over list `createRow` adds class `highlight` and `aria-current="true"` when highlighted. Update the existing `high-score-list.test.ts` fakes. CSS: `#game-over-scores` gets the same `list-style: none; padding: 0` reset as `#high-scores` (team-practices: one rank source), plus a visible `.highlight` style (e.g. accent colour / bold). Overlay CSS must not override `[hidden]` (add `#initials-slot[hidden]`, `#game-over-actions[hidden]` safety if a `display` rule is set on them).
- **D8 — `main.ts` wiring.**
  1. `enteredGameOver(state, next)` → `next = beginInitialsEntry(next, rankFor(highScores.entries(), score))`.
  2. `const done = completedEntry(state, next)` → `highScores.record({ initials: done.letters, score, level, lines, date: new Date().toISOString() })`, then `renderHighScores(homeList, entries)` and `renderHighScores(gameOverList, entries, done.rank - 1)`.
  3. `render`: when game over, call `initialsView(state.entry)` in addition to `screens(state)`.
  4. Register `listenToInitialsKeys(window, isEntering, push)` once at top level (same command queue).
  Note: steps 1 and 2 can't both fire in the same frame (enteredGameOver yields `done: false`).

### Steps (TDD order)
1. `src/core/high-scores.test.ts` — `rankFor` (empty table → 1; tie → after equals (HSC-03); full table, below/equal lowest → null (HSC-04); score 0 → null; 12 000 on full table min 5 000 → expected index), and `insertHighScore` places the entry at `rankFor - 1`. Implement + refactor shared index.
2. `src/app/initials-entry.test.ts` — `applyEntryCommand`: AC-09.7 sequence `a,1,b,c,d` → `ABC`, then `'start'` → done; Enter with <3 letters → same reference; Backspace; Escape → `???` done (AC-09.8), Escape after partial typing → `???`; lowercase / uppercase both accepted; multi-char or non-ASCII letters (`é`, `Shift`) refused.
3. `src/app/app-state.test.ts` — `beginInitialsEntry` (rank → typing, null → no entry); `updateApp` transition sets `entry: null`; while typing: `'start'` never starts a game, `'home'` ignored, game events discarded (INI-06 / AC-08.5); after done: `'start'` → new game (GAM-07), `'home'` → home; non-qualifying game over: `'start'` still replays (AC-08.6); `completedEntry` true once only; same-frame guard (D5). Update existing fixtures to the new game-over shape.
4. `src/app/initials-flow.test.ts` (or in `app-state.test.ts`) — AC-09.5 end to end with a real `createHighScoreStore(null)` seeded through a fake storage holding a full table (min 5 000): game over at 12 000 → rank displayed value, commands `a b c start` → `completedEntry` → `record` → 10 entries, `ABC`/12 000 at `rank - 1`, 5 000 gone. Also AC-09.11 variant with a throwing storage (record still in memory). (App-layer test importing `src/storage/` — test-only, allowed; architecture test only constrains `src/core/`.)
5. `src/input/initials-keys.test.ts` — fake target: letter → `{letter}` + preventDefault; Backspace → erase; Escape → skip; Enter ignored (comes from start key); repeat ignored; Ctrl/Meta/Alt+letter ignored; nothing when `isEntering()` is false (no preventDefault either).
6. `src/render/initials-view.test.ts` — `formatRank(1) === '1ᵉʳ'`, `formatRank(3) === '3ᵉ'`, prompt text « Nouveau record : 3ᵉ ! » (INI-01); letters display; visibility table for null / typing / done; writes only on change. `high-score-list.test.ts`: highlight flag on the right row only, home unaffected.
7. `index.html`, `src/style.css`, `src/main.ts` wiring (D7, D8); delete interim `???` block and its comment; remove the `GAM-06 insertion point` comment in `app-state.ts` once implemented.
8. Update `.buildit/guidelines/team-practices.md` high-score paragraph: replace the interim `???` sentence with the initials-entry flow (entry state in `AppState`, `rankFor`, `completedEntry` record trigger, `listenToInitialsKeys` uses `key` not `code`, same-frame command discard). Also update the "Screens" bullet for the new game-over shape and commands.
9. `npm test`, `npm run build` (typecheck incl. core tsconfig) green.
10. Browser smoke (Playwright MCP, dev server `npm run dev` in background): seed `localStorage['blockfall.highscores']` with a full table (min 5 000) or empty table, lose a game quickly (hard drops), check: rank prompt shown, buttons hidden, typing `a1bcd` shows `A B C`, Enter → table with highlighted `ABC` row + buttons; Enter again → new game; second scenario Escape → `???`; reload → entry on home (AC-09.9). Verify Enter with 2 letters does not replay.
11. Stage every created/modified file outside `.scratch/` (never `.claude/settings.local.json`, never `.scratch/game-loop-and-rendering-smoke.png`, leave the user's `.scratch/plan/` edits untouched), confirm with `git status --porcelain`, set status to-validate.

### Self-critique (applied above)
- *Assumption: Enter can just keep meaning `'start'`.* Risk of a replay while typing → D4 makes `'start'` a submit-only while typing; buttons hidden so no stray click; tested.
- *Same-frame race* (submit + replay in one frame would skip the record with a prev/next predicate) → D5 discard rule + test.
- *Rank vs. inserted position drift* (ties, HSC-03) → D2 shared insertion index; highlight from `rank - 1`, tested on ties.
- *`code` vs `key`*: `code` would make AZERTY users type the wrong letters (`KeyQ` is `A` on AZERTY) → D6 uses `key`; modifier and repeat filtering added; non-letter single chars (`1`, `é`) refused in the app layer.
- *Browser shortcuts*: Backspace may navigate back in old browsers / Escape may exit fullscreen → preventDefault only on handled keys during entry; Escape exiting fullscreen is browser-reserved and acceptable.
- *Game keys that are letters (X, Z, W)* typed as initials: game keyboard queues them but `updateApp` discards outside play (INI-06) — covered by a test in step 3.
- *Leaving game over without recording*: blocked because `'home'`/`'start'` are no-ops while typing — score is always recorded once (validated or skipped).
- *Render purity*: render must not import app → structural `InitialsEntryView` type.
- *Duplicate rank markers* on the new `<ol>` → CSS reset (team-practices rule, not unit-testable; check in browser).
- *Existing tests shape change* (`gameOver` variant gains `entry`) — expect fixture updates in `app-state.test.ts` and possibly `screens.test.ts` (structural `ScreenState` should keep accepting the wider state; don't add `entry` to it).
- *Out of scope*: no `<input>` element, no touch support, no editing of past entries, no change to storage format (initials regex already accepts `???`).

## Progress

### Validation — 27-11-2026 — GO + PASS
- Staging guard: OK (only `.scratch/` entries unstaged/untracked)
- Tests: PASS — `npm test` 30 files / 443 tests; `npm run build` (typecheck incl. core) green
- Review: GO — correctness, performance, security (textContent only, `Object.hasOwn` lookup), style, coverage (repeat/modifier filters, same-frame guard, ties via shared `insertionIndex`), craft OK
- Acceptance: PASS — AC-09.7, AC-09.8, AC-09.5 e2e, INI-01, INI-05/GAM-06 + regression guards (AC-08.6, AC-09.3/09.4, AC-09.11, INP-06)
- Browser smoke (Playwright, Chromium): rank prompt « Nouveau record : 1ᵉʳ ! » / « 9ᵉ ! », buttons hidden while typing, `a1b` → `A B _`, Enter with 2 letters no replay, Backspace, Arrow/Space typed during entry inert, `bcd` → `A B C`, Enter → highlighted row (class + aria-current, colour #00e5ff, bold, no list marker) + Rejouer/Accueil; Enter → new game (score 0); Escape → `???`; full table → ABC at rank 9, lowest entry evicted, still 10 entries; non-qualifying → no prompt, buttons immediately, Enter replays, table unchanged; reload persists; 0 console errors/warnings
- Non-blocking notes for ship: in `.buildit/guidelines/team-practices.md` the new "Initials entry" bullet is glued onto the end of the "High scores" bullet (`… (src/app/app-state.ts). - Initials entry …`) instead of starting its own line, and the preceding sentence "`main.ts` records once per game, gated by … `enteredGameOver`" is now stale (record is gated by `completedEntry`; `enteredGameOver` opens the entry)

### Ship — 27-11-2026
- Readiness: OK — no other IN_PROGRESS branch, no pending API/constraint entries in shared-context
- Shared-context: own Merge readiness row removed; no constraints/decisions to migrate
- Guideline fixes (from validation notes): split the "Initials entry" bullet onto its own line in `team-practices.md`; corrected the stale High scores sentence (record is triggered by `completedEntry`; `enteredGameOver` only opens the entry)
- Retro:
  - Slowdown: the guideline edit made at build time was appended inline to the previous bullet and kept a now-false sentence about the record trigger; caught only at validation.
  - Config: no new rule needed — validation's guideline review already catches it; superseding a decision (task 11 D1) should rewrite the sentence it replaces, which the plan explicitly called for.
  - Plan precision: high — D1–D8 mapped directly to the implementation and tests, with no rework during build.
