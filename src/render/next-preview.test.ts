import { describe, expect, it } from 'vitest'
import { PIECE_TYPES, type PieceType } from '../core'
import type { BoardContext } from './board-renderer'
import { PREVIEW_CELL_SIZE, PREVIEW_SIZE, renderNextPiece } from './next-preview'
import { BOARD_BACKGROUND, PIECE_COLORS } from './palette'

type FillCall = { x: number; y: number; w: number; h: number; fillStyle: unknown }

// Fake 2D context: records each fillRect with the fillStyle current at that time.
function render(type: PieceType | null): FillCall[] {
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
  renderNextPiece(ctx, type)
  return fills
}

const blockOrigins = (type: PieceType) =>
  render(type)
    .slice(1)
    .map(({ x, y }) => [x, y])

describe('next piece preview (NXT-01, NXT-02, NXT-03)', () => {
  it('fits the 120 px slot with 24 px cells', () => {
    expect([PREVIEW_SIZE, PREVIEW_CELL_SIZE]).toEqual([120, 24])
  })

  it.each(PIECE_TYPES)('NXT-01, NXT-02 — %s: clears the whole zone, then draws exactly 4 cells in its colour', (type) => {
    const [background, ...blocks] = render(type)
    expect(background).toEqual({ x: 0, y: 0, w: PREVIEW_SIZE, h: PREVIEW_SIZE, fillStyle: BOARD_BACKGROUND })
    expect(blocks).toHaveLength(4)
    for (const block of blocks) {
      expect(block).toMatchObject({ w: PREVIEW_CELL_SIZE, h: PREVIEW_CELL_SIZE, fillStyle: PIECE_COLORS[type] })
    }
  })

  it('NXT-02, NXT-03 — I is drawn flat (rotation 0), centred on its blocks, not its 4×4 box', () => {
    expect(blockOrigins('I')).toEqual([
      [12, 48],
      [36, 48],
      [60, 48],
      [84, 48],
    ])
  })

  it('NXT-03 — O is centred', () => {
    expect(blockOrigins('O')).toEqual([
      [36, 36],
      [60, 36],
      [36, 60],
      [60, 60],
    ])
  })

  it('NXT-02, NXT-03 — T (3×3) is drawn point up and centred', () => {
    expect(blockOrigins('T')).toEqual([
      [48, 36],
      [24, 60],
      [48, 60],
      [72, 60],
    ])
  })

  it.each(PIECE_TYPES)('NXT-03 — %s: equal left/right and top/bottom margins', (type) => {
    const blocks = render(type).slice(1)
    expect(blocks).toHaveLength(4)
    const left = Math.min(...blocks.map((b) => b.x))
    const right = PREVIEW_SIZE - Math.max(...blocks.map((b) => b.x + b.w))
    const top = Math.min(...blocks.map((b) => b.y))
    const bottom = PREVIEW_SIZE - Math.max(...blocks.map((b) => b.y + b.h))
    expect(left).toBe(right)
    expect(top).toBe(bottom)
  })
})

describe('GAM-01 — empty preview on the home screen (no game)', () => {
  it('only clears the zone when there is no next piece', () => {
    expect(render(null)).toEqual([{ x: 0, y: 0, w: PREVIEW_SIZE, h: PREVIEW_SIZE, fillStyle: BOARD_BACKGROUND }])
  })
})
