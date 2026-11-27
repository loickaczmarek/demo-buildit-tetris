import { describe, expect, it } from 'vitest'
import { createEmptyBoard, type Board } from './board'
import { collides, spawnNextPiece, spawnPiece, startGame, type GameState } from './game'
import { pieceBlocks, type PieceType } from './pieces'
import { sequenceRandom } from './test-helpers'

type Coord = readonly [number, number]

function sortedBlocks(state: GameState): Coord[] {
  return pieceBlocks(state.active)
    .map(({ x, y }): Coord => [x, y])
    .sort((a, b) => a[1] - b[1] || a[0] - b[0])
}

function boardWith(occupied: readonly Coord[], type: PieceType = 'Z'): Board {
  const rows = createEmptyBoard().map((row) => [...row])
  for (const [x, y] of occupied) {
    const row = rows[y]
    if (row) row[x] = type
  }
  return rows
}

describe('AC-01.2 — T spawn (PCE-02, SPN-01, SPN-02)', () => {
  it('places the blocks at (4,0) (3,1) (4,1) (5,1)', () => {
    const state = startGame(sequenceRandom('T', 'O'))
    expect(state.active.type).toBe('T')
    expect(sortedBlocks(state)).toEqual([[4, 0], [3, 1], [4, 1], [5, 1]])
  })
})

describe('AC-01.3 — I spawn (SPN-01, SPN-03)', () => {
  it('places the blocks at (3,0) (4,0) (5,0) (6,0)', () => {
    const state = startGame(sequenceRandom('I', 'O'))
    expect(sortedBlocks(state)).toEqual([[3, 0], [4, 0], [5, 0], [6, 0]])
  })
})

describe('AC-01.4 — O spawn (SPN-01)', () => {
  it('places the blocks at (4,0) (5,0) (4,1) (5,1)', () => {
    const state = startGame(sequenceRandom('O', 'I'))
    expect(sortedBlocks(state)).toEqual([[4, 0], [5, 0], [4, 1], [5, 1]])
  })
})

describe('spawn position of 3×3 pieces (SPN-01, SPN-02)', () => {
  it.each(['T', 'S', 'Z', 'J', 'L'] as const)('%s spawns with its box at x = 3, y = 0', (type) => {
    expect(spawnPiece(type)).toEqual({ type, x: 3, y: 0 })
  })
})

describe('game start (AC-01.1, BRD-03, RNG-03)', () => {
  it('starts on an empty board, not lost', () => {
    const state = startGame(sequenceRandom('T', 'O'))
    expect(state.board).toEqual(createEmptyBoard())
    expect(state.gameOver).toBe(false)
  })
})

describe('AC-01.5 — deterministic draw (RNG-02, RNG-03)', () => {
  it('L, S, I → active L / next S, then active S / next I', () => {
    const random = sequenceRandom('L', 'S', 'I')
    const started = startGame(random)
    expect(started.active.type).toBe('L')
    expect(started.next).toBe('S')

    const after = spawnNextPiece(started, random)
    expect(after.active).toEqual({ type: 'S', x: 3, y: 0 })
    expect(after.next).toBe('I')
    expect(after.gameOver).toBe(false)
  })

  it('does not mutate the input state', () => {
    const random = sequenceRandom('L', 'S', 'I')
    const started = startGame(random)
    const snapshot = structuredClone(started)
    spawnNextPiece(started, random)
    expect(started).toEqual(snapshot)
  })
})

describe('collides (SPN-03)', () => {
  it('ignores empty bounding-box cells outside the board (I at y = -1)', () => {
    expect(collides(createEmptyBoard(), { type: 'I', x: 3, y: -1 })).toBe(false)
  })

  it('detects a block outside the board', () => {
    expect(collides(createEmptyBoard(), { type: 'I', x: 3, y: -2 })).toBe(true)
    expect(collides(createEmptyBoard(), { type: 'O', x: 9, y: 0 })).toBe(true)
    expect(collides(createEmptyBoard(), { type: 'O', x: -1, y: 0 })).toBe(true)
    expect(collides(createEmptyBoard(), { type: 'O', x: 0, y: 19 })).toBe(true)
  })

  it('detects a block on an occupied cell, not an empty-box cell on one', () => {
    expect(collides(boardWith([[4, 1]]), { type: 'T', x: 3, y: 0 })).toBe(true)
    expect(collides(boardWith([[3, 0]]), { type: 'T', x: 3, y: 0 })).toBe(false)
  })
})

describe('spawn overlap ends the game (SPN-04)', () => {
  it('sets gameOver when the next piece overlaps an occupied cell, board unchanged', () => {
    const started = startGame(sequenceRandom('L', 'T'))
    const state: GameState = { ...started, board: boardWith([[4, 1]]) }
    const after = spawnNextPiece(state, sequenceRandom('I'))
    expect(after.gameOver).toBe(true)
    expect(after.active.type).toBe('T')
    expect(after.board).toBe(state.board)
    expect(after.board[1]?.[4]).toBe('Z')
  })
})
