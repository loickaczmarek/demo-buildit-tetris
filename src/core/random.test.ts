import { describe, expect, it } from 'vitest'
import { PIECE_TYPES, type PieceType } from './pieces'
import { createSeededRandom, drawPiece } from './random'

describe('drawPiece (RNG-01, RNG-02)', () => {
  it('maps the [0, 1) interval onto the 7 types in order', () => {
    expect(drawPiece(() => 0)).toBe('I')
    expect(drawPiece(() => 2.5 / 7)).toBe('T')
    expect(drawPiece(() => 0.999999)).toBe('L')
  })

  it('clamps a generator returning exactly 1 to the last type', () => {
    expect(drawPiece(() => 1)).toBe('L')
  })

  it('a constant generator always yields the same type (edge case, not an error)', () => {
    const random = () => 0.5
    expect([drawPiece(random), drawPiece(random), drawPiece(random)]).toEqual(['S', 'S', 'S'])
  })
})

describe('createSeededRandom (RNG-02)', () => {
  it('produces the same sequence for the same seed', () => {
    const a = createSeededRandom(123)
    const b = createSeededRandom(123)
    const seqA = Array.from({ length: 20 }, () => a())
    const seqB = Array.from({ length: 20 }, () => b())
    expect(seqA).toEqual(seqB)
  })

  it('produces values in [0, 1)', () => {
    const random = createSeededRandom(7)
    for (let i = 0; i < 10_000; i++) {
      const value = random()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })
})

describe('AC-01.6 — uniform distribution (RNG-01)', () => {
  it('7 000 draws with a fixed seed give each type between 850 and 1 150 times', () => {
    const random = createSeededRandom(42)
    const counts = new Map<PieceType, number>(PIECE_TYPES.map((t) => [t, 0]))
    for (let i = 0; i < 7_000; i++) {
      const type = drawPiece(random)
      counts.set(type, (counts.get(type) ?? 0) + 1)
    }
    for (const type of PIECE_TYPES) {
      expect(counts.get(type)).toBeGreaterThanOrEqual(850)
      expect(counts.get(type)).toBeLessThanOrEqual(1_150)
    }
  })
})
