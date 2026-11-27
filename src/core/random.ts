import { PIECE_TYPES, type PieceType } from './pieces'

// RNG-02 — injected by the caller; same contract as a float in [0, 1).
export type RandomGenerator = () => number

// RNG-01 — uniform draw among the 7 types. The index is clamped so that a
// generator returning exactly 1 still yields a valid type.
export function drawPiece(random: RandomGenerator): PieceType {
  const last = PIECE_TYPES.length - 1
  const index = Math.min(Math.floor(random() * PIECE_TYPES.length), last)
  return PIECE_TYPES[index] ?? 'L' // unreachable: index is in [0, last]
}

// Default generator: mulberry32, a small uniform 32-bit seeded PRNG.
// Seeding (e.g. from the clock) is the browser layer's job.
export function createSeededRandom(seed: number): RandomGenerator {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
