import { describe, expect, it } from 'vitest'
import { createEmptyBoard, type Board } from './board'
import { startGame, type GameState } from './game'
import { moveLeft, moveRight, rotateClockwise, rotateCounterClockwise } from './movement'
import { PIECE_TYPES, pieceShape, type ActivePiece } from './pieces'
import { boardFromGrid, sequenceRandom, sortedBlocks } from './test-helpers'

function stateWith(active: ActivePiece, board: Board = createEmptyBoard()): GameState {
  return { ...startGame(sequenceRandom('T', 'O')), board, active }
}

const ACTIONS = { moveLeft, moveRight, rotateClockwise, rotateCounterClockwise }

describe('AC-02.1 — move left (MOV-01)', () => {
  it('moves a spawned T to (3,0) (2,1) (3,1) (4,1)', () => {
    const after = moveLeft(startGame(sequenceRandom('T', 'O')))
    expect(sortedBlocks(after.active)).toEqual([[3, 0], [2, 1], [3, 1], [4, 1]])
  })
})

describe('move right (MOV-02)', () => {
  it('moves a spawned T one column to the right', () => {
    const after = moveRight(startGame(sequenceRandom('T', 'O')))
    expect(after.active).toEqual({ type: 'T', x: 4, y: 0, rotation: 0 })
  })
})

describe('AC-02.2 — left wall (COL-01, COL-02)', () => {
  it('refuses to move a T with a block in column 0 to the left', () => {
    const state = stateWith({ type: 'T', x: 0, y: 5, rotation: 0 })
    expect(sortedBlocks(state.active).some(([x]) => x === 0)).toBe(true)
    expect(moveLeft(state)).toBe(state)
  })

  it('lets an empty box column go outside the board, but not a block (SPN-03)', () => {
    const state = stateWith({ type: 'T', x: 0, y: 5, rotation: 1 }) // blocks in column 1..2
    const moved = moveLeft(state)
    expect(moved.active).toEqual({ type: 'T', x: -1, y: 5, rotation: 1 })
    expect(moveLeft(moved)).toBe(moved)
  })
})

describe('right wall (COL-01, COL-02)', () => {
  it('refuses to move a T with a block in column 9 to the right', () => {
    const state = stateWith({ type: 'T', x: 7, y: 5, rotation: 0 })
    expect(sortedBlocks(state.active).some(([x]) => x === 9)).toBe(true)
    expect(moveRight(state)).toBe(state)
  })
})

describe('AC-02.3 — blocked by an occupied cell (COL-02)', () => {
  it('refuses to move an O in columns 4–5 right when (6,1) is occupied', () => {
    const board = boardFromGrid([
      '....OO....',
      '....OO#...',
    ])
    const state = stateWith({ type: 'O', x: 4, y: 0, rotation: 0 }, board)
    expect(moveRight(state)).toBe(state)
  })
})

describe('AC-02.4 — clockwise rotation of the T (ROT-01, ROT-03)', () => {
  it('turns the shape into .X. / .XX / .X. with the box still at (3,1)', () => {
    const after = rotateClockwise(stateWith({ type: 'T', x: 3, y: 1, rotation: 0 }))
    expect(pieceShape(after.active)).toEqual(['.X.', '.XX', '.X.'])
    expect(after.active).toMatchObject({ x: 3, y: 1 })
  })
})

describe('AC-02.5 — counter-clockwise rotation of the T (ROT-02, ROT-03)', () => {
  it('turns the shape into .X. / XX. / .X. with the box still at (3,1)', () => {
    const after = rotateCounterClockwise(stateWith({ type: 'T', x: 3, y: 1, rotation: 0 }))
    expect(pieceShape(after.active)).toEqual(['.X.', 'XX.', '.X.'])
    expect(after.active).toMatchObject({ x: 3, y: 1 })
  })
})

describe('AC-02.6 — refused rotation, no wall kick (ROT-04, COL-02)', () => {
  const state = stateWith({ type: 'I', x: -2, y: 5, rotation: 1 })

  it('starts from a vertical I with its blocks in column 0', () => {
    expect(sortedBlocks(state.active)).toEqual([[0, 5], [0, 6], [0, 7], [0, 8]])
  })

  it.each([
    ['clockwise', rotateClockwise],
    ['counter-clockwise', rotateCounterClockwise],
  ] as const)('refuses the %s rotation: position and orientation unchanged', (_, rotate) => {
    expect(rotate(state)).toBe(state)
    expect(state.active).toEqual({ type: 'I', x: -2, y: 5, rotation: 1 })
  })
})

describe('I rotation at spawn (ROT-04, edge case)', () => {
  it('is refused at y = -1 (vertical blocks would leave the board)', () => {
    const state = startGame(sequenceRandom('I', 'O'))
    expect(state.active.y).toBe(-1)
    expect(rotateClockwise(state)).toBe(state)
    expect(rotateCounterClockwise(state)).toBe(state)
  })

  it('becomes possible one row lower', () => {
    const state = stateWith({ type: 'I', x: 3, y: 0, rotation: 0 })
    expect(rotateClockwise(state).active.rotation).toBe(1)
    expect(rotateCounterClockwise(state).active.rotation).toBe(3)
  })
})

describe('horizontal I against the right wall (ROT-04, COL-02, edge case)', () => {
  const active: ActivePiece = { type: 'I', x: 6, y: 5, rotation: 0 } // blocks in columns 6–9

  it('rotates when the vertical position is free', () => {
    expect(rotateClockwise(stateWith(active)).active).toEqual({ ...active, rotation: 1 })
  })

  it('refuses the rotation when the vertical position overlaps a block', () => {
    const board = boardFromGrid([
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '........#.',
    ])
    const state = stateWith(active, board)
    expect(rotateClockwise(state)).toBe(state)
  })
})

describe('rotation blocked by an occupied cell (COL-02)', () => {
  it('refuses to rotate a T clockwise onto an occupied cell', () => {
    const board = boardFromGrid([
      '..........',
      '....T.....',
      '...TTT....',
      '....#.....',
    ])
    const state = stateWith({ type: 'T', x: 3, y: 1, rotation: 0 }, board)
    expect(rotateClockwise(state)).toBe(state)
  })
})

describe('AC-02.7 — full cycle (ROT-06)', () => {
  it.each(PIECE_TYPES)('4 clockwise rotations restore the %s shape and position', (type) => {
    const initial = stateWith({ type, x: 3, y: 5, rotation: 0 })
    let state = initial
    for (let turn = 1; turn <= 4; turn++) {
      const next = rotateClockwise(state)
      expect(next).not.toBe(state) // each turn accepted, so the cycle is not vacuous
      state = next
    }
    expect(state.active).toEqual(initial.active)
    expect(pieceShape(state.active)).toEqual(pieceShape(initial.active))
  })
})

describe('AC-02.8 — O rotation (ROT-05)', () => {
  it.each([
    ['clockwise', rotateClockwise],
    ['counter-clockwise', rotateCounterClockwise],
  ] as const)('leaves the O blocks unchanged (%s)', (_, rotate) => {
    const state = startGame(sequenceRandom('O', 'T'))
    expect(sortedBlocks(rotate(state).active)).toEqual(sortedBlocks(state.active))
  })
})

describe('moves and rotations never lock the piece (MOV-03, ROT-07)', () => {
  const board = boardFromGrid([
    '..........',
    '..........',
    '..........',
    '....T.....',
    '...TTT....',
    '##########',
  ])
  const state = stateWith({ type: 'T', x: 3, y: 3, rotation: 0 }, board)

  it.each(Object.entries(ACTIONS))('%s on a resting piece leaves board, next and gameOver untouched', (_, action) => {
    const after = action(state)
    expect(after.board).toBe(state.board)
    expect(after.next).toBe(state.next)
    expect(after.gameOver).toBe(false)
  })

  it('a resting piece can still move sideways (no lock)', () => {
    expect(moveLeft(state).active).toEqual({ type: 'T', x: 2, y: 3, rotation: 0 })
  })
})

describe('purity (state + action → new state)', () => {
  it.each(Object.entries(ACTIONS))('%s does not mutate its input', (_, action) => {
    const state = stateWith({ type: 'T', x: 3, y: 5, rotation: 0 })
    const snapshot = structuredClone(state)
    action(state)
    expect(state).toEqual(snapshot)
  })
})
