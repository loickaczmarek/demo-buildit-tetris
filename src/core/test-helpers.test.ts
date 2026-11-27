import { describe, expect, it } from 'vitest'
import { BOARD_HEIGHT, createEmptyBoard } from './board'
import { boardFromGrid, FIXTURE_OCCUPIED } from './test-helpers'

describe('boardFromGrid (test fixture, spec grid notation)', () => {
  it('pads missing rows at the bottom with empty rows (top-aligned)', () => {
    const board = boardFromGrid(['..........'])
    expect(board).toHaveLength(BOARD_HEIGHT)
    expect(board).toEqual(createEmptyBoard())
  })

  it('marks # as occupied and leaves . empty', () => {
    const board = boardFromGrid(['..........', '......#...'])
    expect(board[1]?.[6]).toBe(FIXTURE_OCCUPIED)
    expect(board[1]?.[5]).toBeNull()
    expect(board[0]?.[6]).toBeNull()
  })

  it('treats active-piece letters as empty cells', () => {
    const board = boardFromGrid(['....T.....', '...TTT....'])
    expect(board).toEqual(createEmptyBoard())
  })

  it('throws on a row that is not 10 characters wide', () => {
    expect(() => boardFromGrid(['.........'])).toThrow()
  })

  it('throws on an unknown character', () => {
    expect(() => boardFromGrid(['....?.....'])).toThrow()
  })

  it('throws on more than 20 rows', () => {
    expect(() => boardFromGrid(Array<string>(BOARD_HEIGHT + 1).fill('..........'))).toThrow()
  })
})
