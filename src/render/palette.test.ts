import { describe, expect, it } from 'vitest'
import { PIECE_TYPES } from '../core'
import { BOARD_BACKGROUND, PIECE_COLORS } from './palette'

describe('palette (PCE-03)', () => {
  it('has one colour per piece type', () => {
    expect(Object.keys(PIECE_COLORS).sort()).toEqual([...PIECE_TYPES].sort())
  })

  it('uses 7 pairwise distinct colours, all distinct from the board background', () => {
    const colours = Object.values(PIECE_COLORS).map((colour) => colour.toLowerCase())
    expect(new Set(colours).size).toBe(7)
    expect(colours).not.toContain(BOARD_BACKGROUND.toLowerCase())
  })
})
