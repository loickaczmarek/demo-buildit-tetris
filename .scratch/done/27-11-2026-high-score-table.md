# high-score-table

## Status
to-ship

## Branch
test-before-demo

## Worktree path
none

## Goal
Implémente la partie logique et stockage de `specs/09-high-scores.md` : contenu et tri du tableau (HSC-01..03), qualification et éviction (HSC-04, HSC-05), sauvegarde JSON sous `blockfall.highscores` via une interface de stockage injectable, robuste aux données corrompues et à l'absence de `localStorage` (STO-01..05). Affiche le top 10 sur l'écran ACCUEIL.

Hors périmètre : la saisie des initiales (INI-01..06, AC-09.7, AC-09.8, GAM-06) est traitée par `initials-entry` (task 12) — `#initials-slot` dans `index.html` reste réservé et vide. Ranking logic pure and testable; storage injected (no direct `localStorage` in logic); persistence code in `src/storage/`.

## Acceptance Tests
Details (Given/When/Then) in `specs/09-high-scores.md`. Each test cites its rule IDs.

- AC-09.1 — Tableau vide (STO-02, STO-03): no data under `blockfall.highscores` → the home screen shows an empty Top 10 (« Aucun score » visible, list empty).
- AC-09.2 — Qualification avec un tableau incomplet (HSC-04): table of 4 entries, game ends with 100 → the score qualifies (`qualifies` true = the initials entry would be offered).
- AC-09.3 — Score nul (HSC-04): empty table, score 0 → does not qualify, nothing recorded.
- AC-09.4 — Tableau plein, score insuffisant (HSC-04): full table whose lowest score is 5 000, score 5 000 → does not qualify (equality is not enough), table unchanged.
- AC-09.5 — Tableau plein, nouveau record (HSC-01, HSC-05): full table, lowest 5 000, insert 12 000 with initials `ABC` provided directly → still 10 entries, `ABC` / 12 000 at its place in descending order, the 5 000 entry is gone. Logic-level only (no initials UI).
- AC-09.6 — Égalité (HSC-03): table with `AAA` / 3 000, `BBB` records 3 000 → `AAA` ranked before `BBB`.
- AC-09.9 — Persistance (STO-01, STO-02): a score recorded with `ABC` is written as JSON under `blockfall.highscores` and, after reload (new store over the same storage), appears in the home Top 10.
- AC-09.10 — Données corrompues (STO-03): `blockfall.highscores` = `"{pas du json"` → Top 10 empty, no error; the next save replaces the invalid data.
- AC-09.11 — Stockage indisponible (STO-04): a storage that throws on every access → recording a qualifying score works and the score is in the table for the session, no exception, no blocking message.
- Frontend smoke (Playwright MCP, dev server): play to game over with a score > 0 → score recorded and shown in the home Top 10; survives a reload; a corrupt `localStorage` value does not break the page (empty Top 10, game playable); no console errors.

## Plan

### Decisions (taken non-interactively — defaults chosen)
- **D1 — Interim initials `???`.** Until `initials-entry` ships, a qualifying score is recorded automatically at the transition EN JEU → GAME OVER with initials `???` (the spec's own placeholder for a skipped entry, INI-04). `initials-entry` will replace this auto-record with the entry flow (GAM-06 insertion point already marked in `app-state.ts`). This is what makes the smoke check "score recorded and shown in the Top 10" possible without implementing INI-*. Note it in the code with a one-line comment pointing to `initials-entry`.
- **D2 — Pure ranking in `src/core/high-scores.ts`.** The ranking rules (HSC-01..05) are pure domain logic with no browser access, so they live in the core and inherit its purity barriers (`architecture.test.ts`, `tsconfig.core.json`). The core gets no clock: the entry `date` is a string supplied by the caller. Re-export from `src/core/index.ts`.
- **D3 — Persistence in `src/storage/high-score-store.ts`** (+ barrel `src/storage/index.ts` replacing the `export {}` placeholder): JSON format, parsing/validation, injectable storage, in-memory fallback.
- **D4 — Malformed = whole table empty (STO-03).** Valid stored data must be an array of at most 10 valid entries already in HSC-01 order (non-increasing score). Any deviation (not JSON, not an array, > 10 entries, an invalid entry, unsorted) → empty table. No partial salvage, no re-sorting (KISS; a re-sort could not recover HSC-03 age order anyway).
- **D5 — Display:** home Top 10 rows show rank, initials and score (e.g. `1. ABC 12 000` — exact formatting left to build, keep it readable); level/lines/date are stored (HSC-02) but not displayed (the welcome overlay is small). The full table view with highlight belongs to `initials-entry` (INI-05).

### Steps (TDD: failing test first for each module)

1. **`src/core/high-scores.ts` + `high-scores.test.ts`** (rule IDs in each `describe`):
   - `MAX_HIGH_SCORES = 10`, `HighScoreEntry = { readonly initials: string; readonly score: number; readonly level: number; readonly lines: number; readonly date: string }` (HSC-02), `HighScoreTable = readonly HighScoreEntry[]`.
   - `qualifies(table, score): boolean` — HSC-04: `score > 0 && (table.length < 10 || score > lowest)`. Lowest = last entry (table is sorted).
   - `insertHighScore(table, entry): HighScoreTable` — returns the same reference when the score does not qualify; otherwise inserts **after** every entry with score `>=` entry.score (HSC-03) and slices to 10 (HSC-05: the removed entry is the last one, i.e. the lowest and, among ties, the most recent — this follows from the insertion rule; test it explicitly with a tie at the bottom of a full table and a new higher score).
   - Tests: AC-09.2, AC-09.3, AC-09.4 (+ full table, score lowest+1 qualifies), AC-09.5, AC-09.6, HSC-05 tie eviction, insertion on an empty table, non-qualifying insert returns same reference (`toBe`). Fixtures: a small `entry(initials, score)` helper inside the test file (level 1, lines 0, fixed date string).
2. **`src/storage/high-score-store.ts` + test** (node env, fake storage objects, no jsdom):
   - `HIGH_SCORES_KEY = 'blockfall.highscores'` (STO-01).
   - `KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>` (STO-05).
   - `parseHighScores(raw: string | null): HighScoreTable` — `null` → `[]`; `JSON.parse` in try/catch; validation per D4. Entry validation: `initials` matches `/^([A-Z]{3}|\?\?\?)$/`, `score` positive safe integer, `level` integer ≥ 1, `lines` integer ≥ 0, `date` string. Tests: absent, `"{pas du json"`, `"null"`, `"{}"`, array with a bad entry, 11 entries, unsorted, valid round-trip.
   - `createHighScoreStore(storage: KeyValueStorage | null): { entries(): HighScoreTable; record(entry): boolean }` — loads once at creation (getItem wrapped in try/catch → `[]` on throw, STO-04); `record` applies `insertHighScore`, and when the table changed updates memory **first** then `setItem(key, JSON.stringify(table))` in try/catch (quota / throwing storage ignored silently, STO-04); returns whether it was recorded. `null` storage = memory only.
   - Tests: AC-09.1 (empty storage → `entries()` empty), AC-09.9 (record `ABC` → `setItem` called with the key and JSON; a **new** store over the same fake storage returns `ABC`), AC-09.10 (corrupt → empty, then `record` overwrites the key with valid JSON), AC-09.11 (storage whose `getItem`/`setItem` throw → no throw, `record` returns true and `entries()` contains the score), non-qualifying record does not call `setItem`, `null` storage works.
   - `browserStorage(): KeyValueStorage | null` — returns `window.localStorage` inside try/catch (the getter itself throws `SecurityError` in strict private modes, STO-04). Tiny wiring helper; covered by smoke only (keep it a one-liner, or put it in `main.ts` — build's choice; it must not be called from core/app).
3. **Game-over detection (pure, `src/app/app-state.ts`):** `enteredGameOver(previous: AppState, next: AppState): boolean` (`previous.screen === 'playing' && next.screen === 'gameOver'`) with tests: playing→gameOver true; gameOver→gameOver false (no double record across frames); home→playing false; gameOver→home false. This keeps "record exactly once per game" testable instead of buried in `main.ts`.
4. **`src/render/high-score-list.ts` + test:** `createHighScoreList(elements: { list, empty, createRow })` or a plain `renderHighScores(elements, entries)` — structural types only (no import from `src/app/` or `src/storage/`; it takes `readonly { initials; score }[]`). Uses `textContent` only, never `innerHTML` (stored data is user-controlled). `empty.hidden = entries.length > 0` (« Aucun score » shown only when empty, AC-09.1). Rows produced through an injected `createRow(text)` factory (in the browser: `document.createElement('li')` with `textContent`) and `list.replaceChildren(...rows)`; the fake in tests records calls. Called only at load and after a record — not every frame (NFR-08 spirit). Re-export from `src/render/index.ts`.
5. **`index.html`:** give the « Aucun score » paragraph an id (`id="high-scores-empty"`) and remove the "Filled by the high-score-table feature" comment. Keep `#initials-slot` untouched. Check `.overlay .empty` CSS does not override `[hidden]` (add `.overlay .empty[hidden] { display: none }` only if the rule sets `display`).
6. **`src/main.ts` wiring:** `const highScores = createHighScoreStore(browserStorage())`, render the list once at start (STO-02); in `update`, after `updateApp`, `if (enteredGameOver(previous, next))` → `highScores.record({ initials: '???', score, level, lines, date: new Date().toISOString() })` (D1) and re-render the list if recorded. The real clock stays in `main.ts` (like `Math.random`).
7. **Verify:** `npm test`, `npm run build` (typecheck incl. `tsconfig.core.json`). Then smoke via Playwright MCP on the Vite dev server (read URL from `npm run dev` output; stop it by killing the port listener afterwards): (a) fresh `localStorage.clear()` + reload → « Aucun score »; (b) Jouer, hard-drop (Space) repeatedly until game over → score > 0; Accueil → Top 10 shows `??? <score>`; (c) reload → still shown, `localStorage['blockfall.highscores']` is valid JSON; (d) set the key to `{pas du json` + reload → empty Top 10, Jouer still starts a game; (e) console has no errors.
8. **Guidelines at ship:** add the high-score layout (core ranking / storage store / render list / D1 interim) to `team-practices.md` Source layout.
9. **Staging rule:** before `to-validate`, `git add` every created/modified file outside `.scratch/` (never `.claude/settings.local.json`, never `.scratch/game-loop-and-rendering-smoke.png`, never the user's `.scratch/plan/` edits) and check `git status --porcelain`.

### Self-critique (applied above)
- *Assumption: "score recorded" is possible without initials* → made explicit as D1 (`???`), otherwise the smoke criterion cannot be met in this task.
- *Assumption: `localStorage` access only throws on getItem/setItem* → wrong in strict private modes, the property getter itself throws: added `browserStorage()` guarded accessor.
- *Edge: record firing on every game-over frame* → `enteredGameOver` transition check (step 3), tested.
- *Edge: memory vs storage ordering on a failed save* → memory updated before `setItem`, so STO-04 keeps the session table.
- *Edge: tampered storage injecting markup* → validation regex on initials + `textContent` only.
- *Edge: HSC-05 tie eviction* → test it explicitly, not just implied by AC-09.5.
- *Edge: >10 or unsorted stored arrays* → D4, treated as malformed.
- *Risk: core purity test forbids `Date.now`* → date injected as string from `main.ts`; storage code lives outside core.
- *Vague step: list rendering without jsdom* → injected `createRow` + `replaceChildren` structural types (same pattern as HUD/screens).
- *Out of scope reminder*: no rank display (INI-01), no highlight (INI-05), no keyboard capture on game over (INI-06).

## Progress

### NO-GO cycle 1 — 27-11-2026
- Tests: PASS (26 files, 382 tests; `npm run build` typecheck OK)
- Review: NO-GO — home Top 10 shows the rank twice (`<ol>` decimal marker + `"1. "` prefix in the row text)
- Acceptance: PASS — AC-09.1..AC-09.6, AC-09.9..AC-09.11 covered by unit tests; Playwright smoke OK (score recorded as `???` at game over, shown on home, survives reload, corrupt value → empty Top 10 and game playable, corrupt value replaced at next save, 0 console errors/warnings)

### Fix cycle 1 — 27-11-2026
- Fixed double rank: `#high-scores { list-style: none; padding: 0 }` in src/style.css (rank kept only in the row text `1. ABC 12000`; unit test unchanged)
- Tests: 26 files / 382 passed; `npm run build` OK
- Playwright: computed `list-style-type` of `#high-scores` and its `li` = `none`, innerText `1. ABC 12000 / 2. ??? 208 / 3. ??? 202`; game over records `???` score, survives reload; 0 console errors/warnings

### Validation cycle 2 — 27-11-2026 — GO + PASS
- Staging guard: OK (only `.scratch/` entries unstaged/untracked, ignored by the guard)
- Tests: PASS (26 files / 382 tests); `npm run build` typecheck OK
- Review: GO — correctness, performance, security (textContent only, validated stored data), style, coverage, craft all OK; previous double-rank issue fixed (`#high-scores` and `li` computed `list-style-type: none`)
- Acceptance: PASS — AC-09.1..AC-09.6, AC-09.9..AC-09.11 covered by unit tests; Playwright smoke OK (fresh → « Aucun score »; game over records `??? 202` as valid JSON; Accueil shows `1. ??? 232` in-session; survives reload; corrupt `{pas du json` → empty Top 10, game playable, value replaced at next save; 0 console errors/warnings)
