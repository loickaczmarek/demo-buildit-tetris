import { collides, type GameState } from './game'
import type { ActivePiece, Rotation } from './pieces'

// COL-01, COL-02 — the move applies only if the arrival position is valid;
// a refusal has no effect: the very same state is returned.
// MOV-03, ROT-07 — only the active piece changes, nothing is ever locked.
function tryPlace(state: GameState, candidate: ActivePiece): GameState {
  return collides(state.board, candidate) ? state : { ...state, active: candidate }
}

// ROT-03, ROT-04 — the box top-left corner stays put; no wall kick is tried.
function tryRotate(state: GameState, quarterTurns: 1 | 3): GameState {
  const rotation = ((state.active.rotation + quarterTurns) % 4) as Rotation
  return tryPlace(state, { ...state.active, rotation })
}

// MOV-01
export function moveLeft(state: GameState): GameState {
  return tryPlace(state, { ...state.active, x: state.active.x - 1 })
}

// MOV-02
export function moveRight(state: GameState): GameState {
  return tryPlace(state, { ...state.active, x: state.active.x + 1 })
}

// ROT-01 (ROT-05: the O keeps the same blocks, so it is always accepted)
export function rotateClockwise(state: GameState): GameState {
  return tryRotate(state, 1)
}

// ROT-02 — one counter-clockwise turn = three clockwise quarter turns of the index.
export function rotateCounterClockwise(state: GameState): GameState {
  return tryRotate(state, 3)
}
