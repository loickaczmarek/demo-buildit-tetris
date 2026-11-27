import { describe, expect, it } from 'vitest'
import {
  PIECE_SHAPES,
  PIECE_TYPES,
  pieceBlocks,
  pieceShape,
  rotateShapeClockwise,
  rotateShapeCounterClockwise,
} from './pieces'

describe('piece types (PCE-01)', () => {
  it('has 7 distinct types in order I O T S Z J L', () => {
    expect(PIECE_TYPES).toEqual(['I', 'O', 'T', 'S', 'Z', 'J', 'L'])
  })

  it.each(PIECE_TYPES)('%s is made of 4 blocks', (type) => {
    const blocks = PIECE_SHAPES[type].join('').split('').filter((c) => c === 'X')
    expect(blocks).toHaveLength(4)
  })
})

describe('bounding boxes at rotation 0 (PCE-02)', () => {
  it.each([
    ['I', ['....', 'XXXX', '....', '....']],
    ['O', ['XX', 'XX']],
    ['T', ['.X.', 'XXX', '...']],
    ['S', ['.XX', 'XX.', '...']],
    ['Z', ['XX.', '.XX', '...']],
    ['J', ['X..', 'XXX', '...']],
    ['L', ['..X', 'XXX', '...']],
  ] as const)('%s matches the spec drawing (square box)', (type, shape) => {
    expect(PIECE_SHAPES[type]).toEqual(shape)
    for (const row of shape) expect(row).toHaveLength(shape.length)
  })
})

describe('shape rotation (ROT-01, ROT-02, ROT-05, ROT-06)', () => {
  it('ROT-01 — clockwise turns the T into .X. / .XX / .X.', () => {
    expect(rotateShapeClockwise(PIECE_SHAPES.T)).toEqual(['.X.', '.XX', '.X.'])
  })

  it('ROT-02 — counter-clockwise turns the T into .X. / XX. / .X.', () => {
    expect(rotateShapeCounterClockwise(PIECE_SHAPES.T)).toEqual(['.X.', 'XX.', '.X.'])
  })

  it('ROT-01 — clockwise turns the horizontal I into a vertical bar in box column 2', () => {
    expect(rotateShapeClockwise(PIECE_SHAPES.I)).toEqual(['..X.', '..X.', '..X.', '..X.'])
  })

  it('ROT-05 — the O shape is unchanged by either rotation', () => {
    expect(rotateShapeClockwise(PIECE_SHAPES.O)).toEqual(PIECE_SHAPES.O)
    expect(rotateShapeCounterClockwise(PIECE_SHAPES.O)).toEqual(PIECE_SHAPES.O)
  })

  it.each(PIECE_TYPES)('ROT-06 — 4 turns in the same direction restore the %s shape', (type) => {
    const shape = PIECE_SHAPES[type]
    let cw: readonly string[] = shape
    let ccw: readonly string[] = shape
    for (let i = 0; i < 4; i++) {
      cw = rotateShapeClockwise(cw)
      ccw = rotateShapeCounterClockwise(ccw)
    }
    expect(cw).toEqual(shape)
    expect(ccw).toEqual(shape)
  })

  it.each(PIECE_TYPES)('clockwise then counter-clockwise is the identity for %s', (type) => {
    const shape = PIECE_SHAPES[type]
    expect(rotateShapeCounterClockwise(rotateShapeClockwise(shape))).toEqual(shape)
  })
})

describe('pieceShape (PCE-02, ROT-01)', () => {
  it.each(PIECE_TYPES)('rotation 0 is the PCE-02 drawing for %s', (type) => {
    expect(pieceShape({ type, x: 0, y: 0, rotation: 0 })).toEqual(PIECE_SHAPES[type])
  })

  it('rotation n is the drawing turned clockwise n times', () => {
    const t = PIECE_SHAPES.T
    expect(pieceShape({ type: 'T', x: 0, y: 0, rotation: 1 })).toEqual(rotateShapeClockwise(t))
    expect(pieceShape({ type: 'T', x: 0, y: 0, rotation: 3 })).toEqual(rotateShapeCounterClockwise(t))
  })
})

describe('pieceBlocks (PCE-02, SPN-03)', () => {
  it('offsets the shape blocks by the bounding-box position, in reading order', () => {
    expect(pieceBlocks({ type: 'T', x: 2, y: 5, rotation: 0 })).toEqual([
      { x: 3, y: 5 },
      { x: 2, y: 6 },
      { x: 3, y: 6 },
      { x: 4, y: 6 },
    ])
  })

  it('supports a negative y (box partly above the board)', () => {
    expect(pieceBlocks({ type: 'I', x: 3, y: -1, rotation: 0 })).toEqual([
      { x: 3, y: 0 },
      { x: 4, y: 0 },
      { x: 5, y: 0 },
      { x: 6, y: 0 },
    ])
  })

  it('uses the rotated shape (vertical I in box column 2)', () => {
    expect(pieceBlocks({ type: 'I', x: -2, y: 5, rotation: 1 })).toEqual([
      { x: 0, y: 5 },
      { x: 0, y: 6 },
      { x: 0, y: 7 },
      { x: 0, y: 8 },
    ])
  })
})
