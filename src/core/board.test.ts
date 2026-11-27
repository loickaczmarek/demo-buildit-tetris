import { describe, expect, it } from 'vitest'
import { BOARD_HEIGHT, BOARD_WIDTH, createEmptyBoard } from './board'

describe('AC-01.1 — empty board at start (BRD-01, BRD-03)', () => {
  it('is 10 columns × 20 rows with every cell empty', () => {
    const board = createEmptyBoard()
    expect(BOARD_WIDTH).toBe(10)
    expect(BOARD_HEIGHT).toBe(20)
    expect(board).toHaveLength(20)
    for (const row of board) {
      expect(row).toHaveLength(10)
      expect(row.every((cell) => cell === null)).toBe(true)
    }
  })
})
