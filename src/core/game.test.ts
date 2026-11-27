import { describe, expect, it } from 'vitest'
import { createEmptyBoard } from './board'
import { collides, spawnNextPiece, spawnPiece, startGame, type GameState } from './game'
import { boardFromGrid, FIXTURE_OCCUPIED, sequenceRandom, sortedBlocks } from './test-helpers'

describe('AC-01.2 — T spawn (PCE-02, SPN-01, SPN-02)', () => {
  it('places the blocks at (4,0) (3,1) (4,1) (5,1)', () => {
    const state = startGame(sequenceRandom('T', 'O'))
    expect(state.active.type).toBe('T')
    expect(sortedBlocks(state.active)).toEqual([[4, 0], [3, 1], [4, 1], [5, 1]])
  })
})

describe('AC-01.3 — I spawn (SPN-01, SPN-03)', () => {
  it('places the blocks at (3,0) (4,0) (5,0) (6,0)', () => {
    const state = startGame(sequenceRandom('I', 'O'))
    expect(sortedBlocks(state.active)).toEqual([[3, 0], [4, 0], [5, 0], [6, 0]])
  })
})

describe('AC-01.4 — O spawn (SPN-01)', () => {
  it('places the blocks at (4,0) (5,0) (4,1) (5,1)', () => {
    const state = startGame(sequenceRandom('O', 'I'))
    expect(sortedBlocks(state.active)).toEqual([[4, 0], [5, 0], [4, 1], [5, 1]])
  })
})

describe('spawn position of 3×3 pieces (SPN-01, SPN-02)', () => {
  it.each(['T', 'S', 'Z', 'J', 'L'] as const)('%s spawns with its box at x = 3, y = 0', (type) => {
    expect(spawnPiece(type)).toEqual({ type, x: 3, y: 0, rotation: 0 })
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
    expect(after.active).toEqual({ type: 'S', x: 3, y: 0, rotation: 0 })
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
    expect(collides(createEmptyBoard(), { type: 'I', x: 3, y: -1, rotation: 0 })).toBe(false)
  })

  it('detects a block outside the board', () => {
    expect(collides(createEmptyBoard(), { type: 'I', x: 3, y: -2, rotation: 0 })).toBe(true)
    expect(collides(createEmptyBoard(), { type: 'O', x: 9, y: 0, rotation: 0 })).toBe(true)
    expect(collides(createEmptyBoard(), { type: 'O', x: -1, y: 0, rotation: 0 })).toBe(true)
    expect(collides(createEmptyBoard(), { type: 'O', x: 0, y: 19, rotation: 0 })).toBe(true)
  })

  it('detects a block on an occupied cell, not an empty-box cell on one', () => {
    expect(collides(boardFromGrid(['..........', '....#.....']), { type: 'T', x: 3, y: 0, rotation: 0 })).toBe(true)
    expect(collides(boardFromGrid(['...#......']), { type: 'T', x: 3, y: 0, rotation: 0 })).toBe(false)
  })
})

describe('spawn overlap ends the game (SPN-04)', () => {
  it('sets gameOver when the next piece overlaps an occupied cell, board unchanged', () => {
    const started = startGame(sequenceRandom('L', 'T'))
    const state: GameState = { ...started, board: boardFromGrid(['..........', '....#.....']) }
    const after = spawnNextPiece(state, sequenceRandom('I'))
    expect(after.gameOver).toBe(true)
    expect(after.active.type).toBe('T')
    expect(after.board).toBe(state.board)
    expect(after.board[1]?.[4]).toBe(FIXTURE_OCCUPIED)
  })
})

describe('gravity and drop state at start (GRV-03, SFT-01, SFT-03)', () => {
  it('starts with score 0, an empty gravity counter and no soft drop', () => {
    const state = startGame(sequenceRandom('T', 'O'))
    expect(state.score).toBe(0)
    expect(state.gravityElapsed).toBe(0)
    expect(state.softDropping).toBe(false)
  })
})

describe('score / level / lines contract at start (HUD-01, LVL-01, LVL-02)', () => {
  it('exposes score = 0, level = 1 and lines = 0', () => {
    const state = startGame(sequenceRandom('T', 'O'))
    expect(state.score).toBe(0)
    expect(state.level).toBe(1)
    expect(state.lines).toBe(0)
  })
})

describe('gravity counter reset at spawn (GRV-04)', () => {
  it('resets the counter for the new piece and keeps the held soft-drop key state', () => {
    const started = startGame(sequenceRandom('L', 'S'))
    const state: GameState = { ...started, gravityElapsed: 700, softDropping: true }
    const after = spawnNextPiece(state, sequenceRandom('I'))
    expect(after.gravityElapsed).toBe(0)
    expect(after.softDropping).toBe(true)
  })
})
