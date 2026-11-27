export type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L'

// PCE-01 — spec order; also the index mapping used by the random draw.
export const PIECE_TYPES: readonly PieceType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L']

// PCE-02 — rotation-0 bounding boxes in the spec notation (X = block).
export const PIECE_SHAPES: Record<PieceType, readonly string[]> = {
  I: ['....', 'XXXX', '....', '....'],
  O: ['XX', 'XX'],
  T: ['.X.', 'XXX', '...'],
  S: ['.XX', 'XX.', '...'],
  Z: ['XX.', '.XX', '...'],
  J: ['X..', 'XXX', '...'],
  L: ['..X', 'XXX', '...'],
}

export type Position = { readonly x: number; readonly y: number }

// Number of clockwise quarter turns from the PCE-02 rotation-0 drawing.
export type Rotation = 0 | 1 | 2 | 3

// (x, y) = top-left corner of the bounding box on the board.
export type ActivePiece = {
  readonly type: PieceType
  readonly x: number
  readonly y: number
  readonly rotation: Rotation
}

// Builds an N×N shape where cell (row, col) is read from the source shape.
function remapShape(shape: readonly string[], source: (row: number, col: number) => [number, number]): string[] {
  const n = shape.length
  return Array.from({ length: n }, (_, row) =>
    Array.from({ length: n }, (_, col) => {
      const [r, c] = source(row, col)
      return shape[r]?.[c] ?? '.'
    }).join(''),
  )
}

// ROT-01 — new[row][col] = old[N-1-col][row].
export function rotateShapeClockwise(shape: readonly string[]): string[] {
  return remapShape(shape, (row, col) => [shape.length - 1 - col, row])
}

// ROT-02 — new[row][col] = old[col][N-1-row].
export function rotateShapeCounterClockwise(shape: readonly string[]): string[] {
  return remapShape(shape, (row, col) => [col, shape.length - 1 - row])
}

// The piece's current shape: its PCE-02 drawing turned clockwise `rotation` times.
export function pieceShape(piece: ActivePiece): readonly string[] {
  let shape = PIECE_SHAPES[piece.type]
  for (let turn = 0; turn < piece.rotation; turn++) shape = rotateShapeClockwise(shape)
  return shape
}

// Absolute coordinates of the piece's blocks, in reading order.
export function pieceBlocks(piece: ActivePiece): Position[] {
  return pieceShape(piece).flatMap((row, dy) =>
    [...row].flatMap((cell, dx) => (cell === 'X' ? [{ x: piece.x + dx, y: piece.y + dy }] : [])),
  )
}
