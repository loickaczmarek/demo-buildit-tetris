import { describe, expect, it } from 'vitest'
import { createEmptyBoard, type Board } from './board'
import { startGame, type GameState } from './game'
import { clearLines } from './line-clear'
import { lockPiece, mergePiece } from './lock'
import type { ActivePiece } from './pieces'
import { boardFromGrid, sequenceRandom, sortedBlocks } from './test-helpers'

const EMPTY_ROW = '..........'

// Fixture rows placed at the bottom of the board (rows 20 - n .. 19).
function bottomGrid(rows: readonly string[]): Board {
  return boardFromGrid([...Array<string>(20 - rows.length).fill(EMPTY_ROW), ...rows])
}

// Occupation only ('#' / '.'), so fixture cells and piece cells compare equally.
function occupation(board: Board): string[] {
  return board.map((row) => row.map((cell) => (cell === null ? '.' : '#')).join(''))
}

function lockOn(board: Board, active: ActivePiece): GameState {
  const state: GameState = { ...startGame(sequenceRandom('T', 'O')), board, active }
  return lockPiece(state, sequenceRandom('I'))
}

const I_VERTICAL_COL_9: ActivePiece = { type: 'I', x: 7, y: 16, rotation: 1 }
const I_VERTICAL_COL_0: ActivePiece = { type: 'I', x: -2, y: 16, rotation: 1 }

describe('AC-05.1 — one line (CLR-01, CLR-03, CLR-05)', () => {
  const board = bottomGrid(['#########.'])

  it('places the vertical I in column 9, rows 16–19', () => {
    expect(sortedBlocks(I_VERTICAL_COL_9)).toEqual([[9, 16], [9, 17], [9, 18], [9, 19]])
  })

  it('removes row 19, shifts the 3 remaining I blocks to rows 17–19 and reports 1 line (CLR-06)', () => {
    const result = clearLines(mergePiece(board, I_VERTICAL_COL_9))
    const expected = createEmptyBoard().map((row, y) => (y >= 17 ? row.map((_, x) => (x === 9 ? 'I' : null)) : row))
    expect(result.board).toEqual(expected)
    expect(result.board).toHaveLength(20)
    expect(result.linesCleared).toBe(1)
  })

  it('clears the line as part of the lock (CLR-02, LCK-03)', () => {
    const after = lockOn(board, I_VERTICAL_COL_9)
    expect(occupation(after.board)).toEqual(occupation(bottomGrid(['.........#', '.........#', '.........#'])))
    expect(after.board[19]?.[9]).toBe('I')
  })
})

describe('AC-05.2 — four lines (CLR-03)', () => {
  const board = bottomGrid(['.#########', '.#########', '.#########', '.#########'])

  it('places the vertical I in column 0, rows 16–19', () => {
    expect(sortedBlocks(I_VERTICAL_COL_0)).toEqual([[0, 16], [0, 17], [0, 18], [0, 19]])
  })

  it('empties the whole board and reports 4 lines', () => {
    const result = clearLines(mergePiece(board, I_VERTICAL_COL_0))
    expect(result.board).toEqual(createEmptyBoard())
    expect(result.linesCleared).toBe(4)
  })

  it('empties the whole board through the lock (CLR-02, LCK-03)', () => {
    expect(lockOn(board, I_VERTICAL_COL_0).board).toEqual(createEmptyBoard())
  })
})

describe('AC-05.3 — non-adjacent lines (CLR-03, CLR-04)', () => {
  const board = bottomGrid(['.........I', '#########I', '####.####I', '#########I'])
  const expected = occupation(bottomGrid(['.........#', '####.#####']))

  it('removes rows 17 and 19, row 18 drops to 19 and row 16 to 18, and reports 2 lines', () => {
    const result = clearLines(mergePiece(board, I_VERTICAL_COL_9))
    expect(occupation(result.board)).toEqual(expected)
    expect(result.board[18]?.[9]).toBe('I')
    expect(result.board[19]?.[9]).toBe('I')
    expect(result.linesCleared).toBe(2)
  })

  it('produces the same board through the lock (CLR-02, LCK-03)', () => {
    expect(occupation(lockOn(board, I_VERTICAL_COL_9).board)).toEqual(expected)
  })
})

describe('AC-05.4 — blocks do not fill holes (CLR-04)', () => {
  const board = boardFromGrid([...Array<string>(15).fill(EMPTY_ROW), '..#.......', EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, '######....'])
  const I_FLAT_ROW_19: ActivePiece = { type: 'I', x: 6, y: 18, rotation: 0 }

  it('places the flat I on row 19, columns 6–9', () => {
    expect(sortedBlocks(I_FLAT_ROW_19)).toEqual([[6, 19], [7, 19], [8, 19], [9, 19]])
  })

  it('moves the isolated block from (2,15) to exactly (2,16), leaving the cells below empty', () => {
    const result = clearLines(mergePiece(board, I_FLAT_ROW_19))
    expect(occupation(result.board)).toEqual(occupation(boardFromGrid([...Array<string>(16).fill(EMPTY_ROW), '..#.......'])))
    expect(result.linesCleared).toBe(1)
  })
})

describe('AC-05.5 — no complete line (CLR-02, CLR-06)', () => {
  const board = bottomGrid(['#.........', '##.....###'])
  const O_PIECE: ActivePiece = { type: 'O', x: 3, y: 18, rotation: 0 }

  it('leaves the board unchanged and reports 0 lines', () => {
    const merged = mergePiece(board, O_PIECE)
    const result = clearLines(merged)
    expect(result.board).toEqual(merged)
    expect(result.linesCleared).toBe(0)
  })

  it('the lock only adds the piece blocks to the board (LCK-03)', () => {
    expect(lockOn(board, O_PIECE).board).toEqual(mergePiece(board, O_PIECE))
  })
})

describe('purity (specs/00-overview.md §7)', () => {
  it('clearLines does not mutate its input board', () => {
    const board = mergePiece(bottomGrid(['#########.']), I_VERTICAL_COL_9)
    const snapshot = board.map((row) => [...row])
    clearLines(board)
    expect(board).toEqual(snapshot)
  })
})
