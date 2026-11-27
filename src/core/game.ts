import { BOARD_HEIGHT, BOARD_WIDTH, createEmptyBoard, type Board } from './board'
import { pieceBlocks, type ActivePiece, type PieceType } from './pieces'
import { drawPiece, type RandomGenerator } from './random'

export type GameState = {
  readonly board: Board
  readonly active: ActivePiece
  readonly next: PieceType
  readonly gameOver: boolean
  // SCO-01..05 — drop points (SFT-03, HRD-03) and line points (SCO-02, at LCK-03.2).
  readonly score: number
  // LVL-01, LVL-02 — set to 1 / 0 here; updated at LCK-03.2 (LVL-03: level from lines).
  readonly level: number
  readonly lines: number
  // GRV-03 — accumulated elapsed time (ms) not yet consumed by a gravity tick.
  readonly gravityElapsed: number
  // SFT-01, SFT-05 — whether ↓ is held: key state, so it survives a spawn.
  readonly softDropping: boolean
}

// SPN-01, SPN-02 — bounding-box top-left corner at spawn, rotation 0.
export function spawnPiece(type: PieceType): ActivePiece {
  switch (type) {
    case 'I':
      return { type, x: 3, y: -1, rotation: 0 }
    case 'O':
      return { type, x: 4, y: 0, rotation: 0 }
    default:
      return { type, x: 3, y: 0, rotation: 0 }
  }
}

// Glossary "collision": a block outside the board or on an occupied cell.
// SPN-03 — only blocks count, never the empty cells of the bounding box.
export function collides(board: Board, piece: ActivePiece): boolean {
  return pieceBlocks(piece).some(
    ({ x, y }) => x < 0 || x >= BOARD_WIDTH || y < 0 || y >= BOARD_HEIGHT || board[y]?.[x] !== null,
  )
}

// BRD-03, RNG-03 — empty board; first draw is active, second is next.
export function startGame(random: RandomGenerator): GameState {
  const active = spawnPiece(drawPiece(random))
  return {
    board: createEmptyBoard(),
    active,
    next: drawPiece(random),
    gameOver: false,
    score: 0,
    level: 1,
    lines: 0,
    gravityElapsed: 0,
    softDropping: false,
  }
}

// The next piece becomes active and a new next piece is drawn.
// SPN-04 — if the spawned piece overlaps an occupied cell, the game is lost.
// GRV-04 — every spawn path goes through here, so the gravity counter resets here.
export function spawnNextPiece(state: GameState, random: RandomGenerator): GameState {
  const active = spawnPiece(state.next)
  return {
    ...state,
    active,
    next: drawPiece(random),
    gameOver: collides(state.board, active),
    gravityElapsed: 0,
  }
}
