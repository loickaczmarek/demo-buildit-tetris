import { describe, expect, it } from 'vitest'
import { PIECE_SHAPES, PIECE_TYPES, pieceBlocks } from './pieces'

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

describe('pieceBlocks (PCE-02, SPN-03)', () => {
  it('offsets the shape blocks by the bounding-box position, in reading order', () => {
    expect(pieceBlocks({ type: 'T', x: 2, y: 5 })).toEqual([
      { x: 3, y: 5 },
      { x: 2, y: 6 },
      { x: 3, y: 6 },
      { x: 4, y: 6 },
    ])
  })

  it('supports a negative y (box partly above the board)', () => {
    expect(pieceBlocks({ type: 'I', x: 3, y: -1 })).toEqual([
      { x: 3, y: 0 },
      { x: 4, y: 0 },
      { x: 5, y: 0 },
      { x: 6, y: 0 },
    ])
  })
})
