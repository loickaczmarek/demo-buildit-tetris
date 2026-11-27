import type { PieceType } from './pieces'

export const BOARD_WIDTH = 10
export const BOARD_HEIGHT = 20

// BRD-02: an empty cell is null; an occupied cell remembers the piece type.
export type Cell = PieceType | null

// Row-major: board[y][x], y = 0 is the top row.
export type Board = readonly (readonly Cell[])[]

export function createEmptyRow(): Cell[] {
  return Array<Cell>(BOARD_WIDTH).fill(null)
}

export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_HEIGHT }, createEmptyRow)
}
