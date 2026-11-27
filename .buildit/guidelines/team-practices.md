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
- Coordinates: `(x, y)`, `x` = column 0 (left) → 9 (right), `y` = row 0 (top) → 19 (bottom)

## Source layout
- `src/core/`: pure game core (no DOM, no real time, no global random, no import outside `src/core/`, no bare package import)
- One folder per browser layer: `src/input/` (keyboard → actions), `src/loop/` (rAF loop), `src/render/` (Canvas 2D), `src/storage/` (`localStorage`); browser entry `src/main.ts`
- Core purity is enforced by two barriers (specs/00-overview.md §7): `tsconfig.core.json` (lib ES2022 only, `types: []`, excludes tests; run by `npm run typecheck`, itself run by `npm run build`) catches DOM leaks at type level; `src/core/architecture.test.ts` catches forbidden identifiers (time, random, storage, timers) and cross-layer imports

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
