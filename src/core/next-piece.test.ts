import { describe, expect, it } from 'vitest'
import { createEmptyBoard } from './board'
import { startGame } from './game'
import { hardDrop } from './gravity'
import type { PieceType } from './pieces'
import { createSeededRandom, type RandomGenerator } from './random'
import { sequenceRandom } from './test-helpers'

describe('next piece (spec 07)', () => {
  it('AC-07.1 — at start, the first draw is active and the second is shown as next (NXT-01, RNG-03)', () => {
    const state = startGame(sequenceRandom('T', 'L'))
    expect(state.active.type).toBe('T')
    expect(state.next).toBe('L')
  })

  it('AC-07.2 — the lock promotes next to active and draws a new next in the same state (NXT-04)', () => {
    const random = sequenceRandom('T', 'L', 'Z')
    const locked = hardDrop(startGame(random), random)
    expect(locked.active.type).toBe('L')
    expect(locked.next).toBe('Z')
  })

  it('AC-07.3 — over 50 pieces, each spawned piece is the one previewed just before, never redrawn (NXT-05)', () => {
    const seeded = createSeededRandom(20261127)
    let draws = 0
    const random: RandomGenerator = () => {
      draws++
      return seeded()
    }
    let state = startGame(random)
    const promised: PieceType[] = []
    for (let piece = 0; piece < 50; piece++) {
      // Empty board before each drop: keeps the game alive (no SPN-04 top-out) through the real spawn path.
      state = { ...state, board: createEmptyBoard() }
      const shown = state.next
      promised.push(shown)
      state = hardDrop(state, random)
      expect(state.gameOver).toBe(false)
      expect(state.active.type).toBe(shown)
    }
    expect(draws).toBe(2 + 50)
    expect(new Set(promised).size).toBeGreaterThan(1)
  })
})
