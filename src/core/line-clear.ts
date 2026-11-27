import { BOARD_HEIGHT, createEmptyRow, type Board, type Cell } from './board'

// CLR-01 — a row is complete when all its cells are occupied.
function isComplete(row: readonly Cell[]): boolean {
  return row.every((cell) => cell !== null)
}

// CLR-03 — every complete row is removed at once.
// CLR-04 — the kept rows keep their content and order, so each drops by the
// number of removed rows below it (no per-block gravity).
// CLR-05 — empty rows are added on top to keep BOARD_HEIGHT rows.
// CLR-06 — linesCleared is handed to the score step of the lock (LCK-03.2).
// CLR-07 — synchronous: the clear is instantaneous.
export function clearLines(board: Board): { board: Board; linesCleared: number } {
  const kept = board.filter((row) => !isComplete(row))
  const linesCleared = BOARD_HEIGHT - kept.length
  return {
    board: [...Array.from({ length: linesCleared }, createEmptyRow), ...kept],
    linesCleared,
  }
}
