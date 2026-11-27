import { collides, type GameState } from './game'
import { lockPiece } from './lock'
import type { ActivePiece } from './pieces'
import type { RandomGenerator } from './random'
import { gravityIntervalForLevel } from './score'

const SOFT_DROP_INTERVAL_MS = 50 // SFT-01
const SOFT_DROP_POINTS_PER_ROW = 1 // SFT-03
const HARD_DROP_POINTS_PER_ROW = 2 // HRD-03

// GRV-02 / SPD-01 — interval of the current level. LVL-04: tick reads it once
// per call and returns at a lock, so a level-up applies from the next piece.
function gravityInterval(state: GameState): number {
  return gravityIntervalForLevel(state.level)
}

// SFT-01 — soft drop sets the rhythm (50 ms, or gravity if shorter); the two never stack.
function stepInterval(state: GameState): number {
  const gravity = gravityInterval(state)
  return state.softDropping ? Math.min(SOFT_DROP_INTERVAL_MS, gravity) : gravity
}

// GRV-01 — one row down, earning `points`; LCK-01 / SFT-04 — locks when blocked.
function stepDown(state: GameState, random: RandomGenerator, points: number): { state: GameState; locked: boolean } {
  const candidate = { ...state.active, y: state.active.y + 1 }
  if (collides(state.board, candidate)) return { state: lockPiece(state, random), locked: true }
  return { state: { ...state, active: candidate, score: state.score + points }, locked: false }
}

// GRV-03 — consumes the injected elapsed time, one tick per interval.
// Edge case GRV-04: once a tick locks, the remaining ticks are dropped
// (the new piece starts with a counter reset by spawnNextPiece).
// The 100 ms frame cap (NFR-06) is the loop's job, not the core's.
export function tick(state: GameState, elapsedMs: number, random: RandomGenerator): GameState {
  if (state.gameOver) return state
  const interval = stepInterval(state)
  const points = state.softDropping ? SOFT_DROP_POINTS_PER_ROW : 0
  let current = state
  let counter = state.gravityElapsed + elapsedMs
  while (counter >= interval) {
    counter -= interval
    const step = stepDown(current, random, points)
    if (step.locked) return step.state
    current = step.state
  }
  return { ...current, gravityElapsed: counter }
}

// SFT-02 — ↓ pressed: immediate first step, the 50 ms rhythm starts from it.
// A repeated press while held is ignored.
export function startSoftDrop(state: GameState, random: RandomGenerator): GameState {
  if (state.gameOver || state.softDropping) return state
  return stepDown({ ...state, softDropping: true, gravityElapsed: 0 }, random, SOFT_DROP_POINTS_PER_ROW).state
}

// SFT-05 — ↓ released: normal gravity resumes from the current counter.
export function stopSoftDrop(state: GameState): GameState {
  return state.softDropping ? { ...state, softDropping: false } : state
}

// HRD-01 — lowest valid position reachable straight down from the active piece.
export function landingPiece(state: GameState): ActivePiece {
  let piece = state.active
  while (!collides(state.board, { ...piece, y: piece.y + 1 })) piece = { ...piece, y: piece.y + 1 }
  return piece
}

// HRD-01..04 — drop to the landing position, 2 points per row, lock at once.
export function hardDrop(state: GameState, random: RandomGenerator): GameState {
  if (state.gameOver) return state
  const landed = landingPiece(state)
  const score = state.score + HARD_DROP_POINTS_PER_ROW * (landed.y - state.active.y)
  return lockPiece({ ...state, active: landed, score }, random)
}
