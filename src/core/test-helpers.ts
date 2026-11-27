import { BOARD_HEIGHT, BOARD_WIDTH, createEmptyBoard, type Board, type Cell } from './board'
import { PIECE_TYPES, pieceBlocks, type ActivePiece, type PieceType } from './pieces'
import type { RandomGenerator } from './random'

// Deterministic generator for tests: yields the given piece types in order
// (mid-point of each type's 1/7 interval, robust to float rounding), then
// throws so that an unexpected extra draw is visible.
export function sequenceRandom(...types: PieceType[]): RandomGenerator {
  let index = 0
  return () => {
    const type = types[index++]
    if (type === undefined) throw new Error('sequenceRandom: sequence exhausted')
    return (PIECE_TYPES.indexOf(type) + 0.5) / PIECE_TYPES.length
  }
}

// Piece type stored in fixture cells drawn as '#' (only emptiness matters).
export const FIXTURE_OCCUPIED: PieceType = 'Z'

// Board from the spec grid notation, one string per row, top-aligned
// (missing rows below are empty): '.' = empty, '#' = occupied, a piece
// letter = block of the active piece, described separately, so empty here.
// Malformed fixtures throw instead of silently testing the wrong board.
export function boardFromGrid(rows: readonly string[]): Board {
  if (rows.length > BOARD_HEIGHT) throw new Error(`boardFromGrid: more than ${BOARD_HEIGHT} rows`)
  return createEmptyBoard().map((emptyRow, y) => {
    const row = rows[y]
    if (row === undefined) return emptyRow
    if (row.length !== BOARD_WIDTH) throw new Error(`boardFromGrid: row ${y} is not ${BOARD_WIDTH} wide`)
    return [...row].map((char, x): Cell => {
      if (char === '#') return FIXTURE_OCCUPIED
      if (char === '.' || (PIECE_TYPES as readonly string[]).includes(char)) return null
      throw new Error(`boardFromGrid: unknown character '${char}' at (${x},${y})`)
    })
  })
}

// Absolute block coordinates as [x, y] pairs, sorted by row then column.
export function sortedBlocks(piece: ActivePiece): [number, number][] {
  return pieceBlocks(piece)
    .map(({ x, y }): [number, number] => [x, y])
    .sort((a, b) => a[1] - b[1] || a[0] - b[0])
}
