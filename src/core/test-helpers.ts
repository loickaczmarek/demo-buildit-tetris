import { PIECE_TYPES, type PieceType } from './pieces'
import type { RandomGenerator } from './random'

// Deterministic generator for tests: yields the given piece types in order
// (mid-point of each type's 1/7 interval, robust to float rounding), then
// throws so that an unexpected extra draw is visible.
export function sequenceRandom(...types: PieceType[]): RandomGenerator {
  let index = 0
  return () => {
    const type = types[index++]
    if (type === undefined) throw new Error('sequenceRandom: sequence exhausted')
    return (PIECE_TYPES.indexOf(type) + 0.5) / PIECE_TYPES.length
  }
}
