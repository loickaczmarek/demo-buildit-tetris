import { BOARD_HEIGHT, BOARD_WIDTH, pieceBlocks, type GameState } from '../core'
import { BOARD_BACKGROUND, GRID_COLOR, PIECE_COLORS } from './palette'

export const CELL_SIZE = 30
export const CANVAS_WIDTH = BOARD_WIDTH * CELL_SIZE
export const CANVAS_HEIGHT = BOARD_HEIGHT * CELL_SIZE

// The subset of the Canvas 2D API the renderer uses (fakeable in tests).
export type BoardContext = Pick<CanvasRenderingContext2D, 'fillStyle' | 'strokeStyle' | 'lineWidth' | 'fillRect' | 'strokeRect'>

function fillCell(ctx: BoardContext, x: number, y: number): void {
  ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE)
}

// NFR-08 — plain Canvas 2D redraw of the whole well each frame:
// background and grid, locked cells in their type colour (BRD-02), then the active piece.
// GAM-01 — no game (home screen): blank well. GAM-04 — once the game is over,
// the active piece is the one that could not spawn: it is not drawn.
export function renderBoard(ctx: BoardContext, state: GameState | null): void {
  ctx.fillStyle = BOARD_BACKGROUND
  ctx.strokeStyle = GRID_COLOR
  ctx.lineWidth = 1
  for (let y = 0; y < BOARD_HEIGHT; y++) {
    for (let x = 0; x < BOARD_WIDTH; x++) {
      fillCell(ctx, x, y)
      ctx.strokeRect(x * CELL_SIZE + 0.5, y * CELL_SIZE + 0.5, CELL_SIZE - 1, CELL_SIZE - 1)
    }
  }
  if (!state) return
  state.board.forEach((row, y) =>
    row.forEach((cell, x) => {
      if (cell === null) return
      ctx.fillStyle = PIECE_COLORS[cell]
      fillCell(ctx, x, y)
    }),
  )
  if (state.gameOver) return
  ctx.fillStyle = PIECE_COLORS[state.active.type]
  for (const { x, y } of pieceBlocks(state.active)) fillCell(ctx, x, y)
}
