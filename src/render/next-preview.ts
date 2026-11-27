import { pieceBlocks, type PieceType } from '../core'
import type { BoardContext } from './board-renderer'
import { BOARD_BACKGROUND, PIECE_COLORS } from './palette'

// 5 cells of 24 px fill the 120 px NEXT slot and leave a margin around the I.
export const PREVIEW_CELL_SIZE = 24
export const PREVIEW_SIZE = 5 * PREVIEW_CELL_SIZE

// Offset (px) that centres the span [min, max] of block indices in the zone.
function centringOffset(values: number[]): number {
  const min = Math.min(...values)
  const span = (Math.max(...values) - min + 1) * PREVIEW_CELL_SIZE
  return (PREVIEW_SIZE - span) / 2 - min * PREVIEW_CELL_SIZE
}

// NXT-01 — clears the zone, so only one piece is ever visible.
// NXT-02 — rotation 0, in the piece's colour.
// NXT-03 — centred on the blocks' extent, not the bounding box
// (the I's and the 3×3 pieces' rotation-0 boxes have empty rows).
// GAM-01 — no game (home screen): empty zone.
export function renderNextPiece(ctx: BoardContext, type: PieceType | null): void {
  ctx.fillStyle = BOARD_BACKGROUND
  ctx.fillRect(0, 0, PREVIEW_SIZE, PREVIEW_SIZE)
  if (!type) return
  const blocks = pieceBlocks({ type, x: 0, y: 0, rotation: 0 })
  const offsetX = centringOffset(blocks.map(({ x }) => x))
  const offsetY = centringOffset(blocks.map(({ y }) => y))
  ctx.fillStyle = PIECE_COLORS[type]
  for (const { x, y } of blocks) {
    ctx.fillRect(offsetX + x * PREVIEW_CELL_SIZE, offsetY + y * PREVIEW_CELL_SIZE, PREVIEW_CELL_SIZE, PREVIEW_CELL_SIZE)
  }
}
