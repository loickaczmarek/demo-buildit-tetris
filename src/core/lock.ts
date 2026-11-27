import type { Board } from './board'
import { spawnNextPiece, type GameState } from './game'
import { clearLines } from './line-clear'
import { pieceBlocks, type ActivePiece } from './pieces'
import type { RandomGenerator } from './random'

// LCK-02 — each block of the piece becomes an occupied cell holding its type.
export function mergePiece(board: Board, piece: ActivePiece): Board {
  const merged = board.map((row) => [...row])
  for (const { x, y } of pieceBlocks(piece)) {
    const row = merged[y]
    if (row !== undefined) row[x] = piece.type
  }
  return merged
}

// LCK-03 — post-lock sequence, in the spec order.
export function lockPiece(state: GameState, random: RandomGenerator): GameState {
  // LCK-03.1 — line clear (CLR-02: only ever triggered here, right after the merge)
  const { board } = clearLines(mergePiece(state.board, state.active))
  // LCK-03.2 — score/lines/level: consumes linesCleared from clearLines (task score-and-levels)
  // LCK-03.3/4 — next piece becomes active, new draw, spawn game-over check (SPN-04)
  return spawnNextPiece({ ...state, board }, random)
}
