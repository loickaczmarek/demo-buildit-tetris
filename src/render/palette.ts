import type { PieceType } from '../core'

// Blockfall neon theme on a dark background.
export const BOARD_BACKGROUND = '#0B1026'
export const GRID_COLOR = '#1A2142'

// PCE-03 — one distinct colour per piece type (reused by the next-piece preview).
export const PIECE_COLORS: Readonly<Record<PieceType, string>> = {
  I: '#00E5FF',
  O: '#FFD600',
  T: '#D500F9',
  S: '#00E676',
  Z: '#FF1744',
  J: '#2979FF',
  L: '#FF9100',
}
