import type { GameState } from './game'

// SCO-02 — base points per number of lines cleared in one lock (× level).
const LINE_CLEAR_POINTS: Readonly<Record<number, number>> = { 1: 100, 2: 300, 3: 500, 4: 800 }

// SPD-01 — gravity interval (ms per row), indexed by level - 1.
// SPD-02 — levels beyond the table keep the last (fastest) interval.
const GRAVITY_INTERVALS_MS = [1000, 900, 800, 700, 600, 500, 450, 400, 350, 300, 250, 200, 150, 120, 100] as const

// LVL-03 — no maximum.
export function levelForLines(lines: number): number {
  return 1 + Math.floor(lines / 10)
}

export function gravityIntervalForLevel(level: number): number {
  return GRAVITY_INTERVALS_MS[Math.min(level, GRAVITY_INTERVALS_MS.length) - 1] ?? GRAVITY_INTERVALS_MS[0]
}

// LCK-03.2 — points use the level at lock time, before any level-up (SCO-02);
// lines accumulate (LVL-01) and the level follows them (LVL-03).
// No line cleared (CLR-06): same state reference.
export function applyLineClear(state: GameState, linesCleared: number): GameState {
  if (linesCleared === 0) return state
  const lines = state.lines + linesCleared
  return {
    ...state,
    score: state.score + (LINE_CLEAR_POINTS[linesCleared] ?? 0) * state.level,
    lines,
    level: levelForLines(lines),
  }
}
