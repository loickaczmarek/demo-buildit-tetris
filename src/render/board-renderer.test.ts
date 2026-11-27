import { describe, expect, it } from 'vitest'
import { startGame, type Board, type GameState } from '../core'
import { sequenceRandom, sortedBlocks } from '../core/test-helpers'
import { CANVAS_HEIGHT, CANVAS_WIDTH, CELL_SIZE, renderBoard, type BoardContext } from './board-renderer'
import { BOARD_BACKGROUND, PIECE_COLORS } from './palette'

type FillCall = { x: number; y: number; w: number; h: number; fillStyle: unknown }

// Fake 2D context: records each fillRect with the fillStyle current at that time.
function fakeContext() {
  const fills: FillCall[] = []
  const ctx: BoardContext = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    fillRect(x, y, w, h) {
      fills.push({ x, y, w, h, fillStyle: ctx.fillStyle })
    },
    strokeRect() {},
  }
  return { ctx, fills }
}

function stateWith(board: Board): GameState {
  return { ...startGame(sequenceRandom('T', 'O')), board }
}

function boardWithCells(cells: { x: number; y: number; type: 'I' | 'S' | 'L' }[]): Board {
  const board = startGame(sequenceRandom('T', 'O')).board.map((row) => [...row])
  for (const { x, y, type } of cells) {
    const row = board[y]
    if (row) row[x] = type
  }
  return board
}

describe('board renderer (BRD-02, PCE-03, NFR-08)', () => {
  const occupied = [
    { x: 0, y: 19, type: 'I' as const },
    { x: 9, y: 19, type: 'S' as const },
    { x: 5, y: 10, type: 'L' as const },
  ]
  const state = stateWith(boardWithCells(occupied))
  const { ctx, fills } = fakeContext()
  renderBoard(ctx, state)
  const at = (x: number, y: number, colour: string) =>
    fills.findIndex((f) => f.x === x * CELL_SIZE && f.y === y * CELL_SIZE && f.w === CELL_SIZE && f.h === CELL_SIZE && f.fillStyle === colour)

  it('sizes the canvas at 10×20 cells of 30 px', () => {
    expect([CELL_SIZE, CANVAS_WIDTH, CANVAS_HEIGHT]).toEqual([30, 300, 600])
  })

  it('draws 200 background cells, one per position', () => {
    const background = fills.filter((f) => f.fillStyle === BOARD_BACKGROUND)
    expect(background).toHaveLength(200)
    expect(new Set(background.map((f) => `${f.x},${f.y},${f.w},${f.h}`)).size).toBe(200)
  })

  it('draws each occupied cell at (x·30, y·30) with its type colour, after the background', () => {
    const lastBackground = fills.map((f) => f.fillStyle).lastIndexOf(BOARD_BACKGROUND)
    for (const { x, y, type } of occupied) {
      expect(at(x, y, PIECE_COLORS[type])).toBeGreaterThan(lastBackground)
    }
  })

  it('draws the 4 blocks of the active piece with its colour, last', () => {
    const colour = PIECE_COLORS[state.active.type]
    const activeFills = fills.filter((f) => f.fillStyle === colour)
    expect(activeFills.map((f) => [f.x / CELL_SIZE, f.y / CELL_SIZE])).toEqual(sortedBlocks(state.active))
    expect(fills.slice(-4).every((f) => f.fillStyle === colour)).toBe(true)
  })
})

describe('GAM-04, GAM-05 — game over keeps the well visible without the piece that could not spawn', () => {
  it('draws the locked cells but not the active piece when gameOver', () => {
    const board = boardWithCells([{ x: 4, y: 1, type: 'L' }])
    const { ctx, fills } = fakeContext()
    renderBoard(ctx, { ...stateWith(board), gameOver: true })
    expect(fills.filter((f) => f.fillStyle === PIECE_COLORS.L)).toHaveLength(1)
    expect(fills.filter((f) => f.fillStyle === PIECE_COLORS.T)).toEqual([])
  })
})

describe('GAM-01 — blank well on the home screen (no game)', () => {
  it('draws only the 200 background cells when there is no game', () => {
    const { ctx, fills } = fakeContext()
    renderBoard(ctx, null)
    expect(fills).toHaveLength(200)
    expect(fills.every((f) => f.fillStyle === BOARD_BACKGROUND)).toBe(true)
  })
})
