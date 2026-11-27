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

// (x, y) = top-left corner of the bounding box on the board.
export type ActivePiece = { readonly type: PieceType; readonly x: number; readonly y: number }

// Absolute coordinates of the piece's blocks, in reading order.
export function pieceBlocks(piece: ActivePiece): Position[] {
  return PIECE_SHAPES[piece.type].flatMap((row, dy) =>
    [...row].flatMap((cell, dx) => (cell === 'X' ? [{ x: piece.x + dx, y: piece.y + dy }] : [])),
  )
}
