import { describe, expect, it } from 'vitest'
import { createEmptyBoard, type Board } from './board'
import { spawnPiece, startGame, type GameState } from './game'
import { hardDrop, landingPiece, startSoftDrop, stopSoftDrop, tick } from './gravity'
import { moveRight } from './movement'
import type { ActivePiece } from './pieces'
import { boardFromGrid, sequenceRandom, sortedBlocks } from './test-helpers'

function stateWith(active: ActivePiece, board: Board = createEmptyBoard()): GameState {
  return { ...startGame(sequenceRandom('T', 'O')), active, board }
}

function occupiedBy(board: Board, cells: [number, number][]): (string | null | undefined)[] {
  return cells.map(([x, y]) => board[y]?.[x])
}

const O_ON_FLOOR: ActivePiece = { type: 'O', x: 4, y: 18, rotation: 0 }
const O_FLOOR_CELLS: [number, number][] = [[4, 18], [5, 18], [4, 19], [5, 19]]

describe('AC-04.1 — gravity step (GRV-01, GRV-03)', () => {
  it('moves a spawned T one row down after 1 000 ms at level 1', () => {
    const random = sequenceRandom('T', 'O')
    const after = tick(startGame(random), 1000, random)
    expect(after.active).toEqual({ type: 'T', x: 3, y: 1, rotation: 0 })
    expect(after.gravityElapsed).toBe(0)
  })
})

describe('AC-04.2 — no step before the interval (GRV-03)', () => {
  it('leaves the piece in place after 999 ms and keeps the elapsed time', () => {
    const random = sequenceRandom('T', 'O')
    const started = startGame(random)
    const after = tick(started, 999, random)
    expect(after.active).toEqual(started.active)
    expect(after.gravityElapsed).toBe(999)
  })
})

describe('time-based gravity counter (GRV-03, NFR-04)', () => {
  it('accumulates across frames and subtracts the interval instead of resetting', () => {
    const random = sequenceRandom('T', 'O')
    const after = tick(tick(startGame(random), 600, random), 600, random)
    expect(after.active.y).toBe(1)
    expect(after.gravityElapsed).toBe(200)
  })

  it('applies several ticks of one frame one by one', () => {
    const random = sequenceRandom('T', 'O')
    const after = tick(startGame(random), 2500, random)
    expect(after.active.y).toBe(2)
    expect(after.gravityElapsed).toBe(500)
  })

  it('awards no point for gravity steps (SFT-03)', () => {
    const random = sequenceRandom('T', 'O')
    expect(tick(startGame(random), 3000, random).score).toBe(0)
  })
})

describe('AC-04.3 — lock on the floor (LCK-01, LCK-02)', () => {
  it('locks an O resting on row 19 and spawns the next piece', () => {
    const random = sequenceRandom('I')
    const state = stateWith(O_ON_FLOOR)
    const after = tick(state, 1000, random)
    expect(occupiedBy(after.board, O_FLOOR_CELLS)).toEqual(['O', 'O', 'O', 'O'])
    expect(after.active).toEqual(spawnPiece(state.next))
    expect(after.next).toBe('I')
    expect(after.gravityElapsed).toBe(0)
  })
})

describe('lock on the stack (LCK-01)', () => {
  it('locks a piece resting on occupied cells above them', () => {
    const board = boardFromGrid([...Array<string>(19).fill('..........'), '....##....'])
    const after = tick(stateWith({ type: 'O', x: 4, y: 17, rotation: 0 }, board), 1000, sequenceRandom('I'))
    expect(occupiedBy(after.board, [[4, 17], [5, 17], [4, 18], [5, 18]])).toEqual(['O', 'O', 'O', 'O'])
  })
})

describe('AC-04.4 — slide before lock (LCK-04)', () => {
  const board = boardFromGrid([...Array<string>(18).fill('..........'), '....#.....'])
  const resting = stateWith({ type: 'O', x: 4, y: 16, rotation: 0 }, board)

  it('locks at the next tick when not moved (the piece really rests)', () => {
    expect(tick(resting, 1000, sequenceRandom('I')).board).not.toBe(board)
  })

  it('falls into the free column instead of locking when moved right first', () => {
    const after = tick(moveRight(resting), 1000, sequenceRandom())
    expect(after.active).toEqual({ type: 'O', x: 5, y: 17, rotation: 0 })
    expect(after.board).toBe(board)
  })
})

describe('several ticks in one frame, lock at the first (GRV-04)', () => {
  it('does not apply the remaining ticks to the new piece', () => {
    const state = stateWith(O_ON_FLOOR)
    const after = tick(state, 2500, sequenceRandom('I'))
    expect(occupiedBy(after.board, O_FLOOR_CELLS)).toEqual(['O', 'O', 'O', 'O'])
    expect(after.active).toEqual(spawnPiece(state.next))
    expect(after.gravityElapsed).toBe(0)
  })
})

describe('AC-04.5 — soft drop (SFT-01, SFT-02, SFT-03)', () => {
  it('descends 3 rows in 100 ms held (1 immediate + 2 × 50 ms) for 3 points', () => {
    const random = sequenceRandom('T', 'O')
    const pressed = startSoftDrop(startGame(random), random)
    expect(pressed.active.y).toBe(1)
    expect(pressed.score).toBe(1)
    expect(tick(pressed, 49, random).active.y).toBe(1)
    const held = tick(pressed, 100, random)
    expect(held.active.y).toBe(3)
    expect(held.score).toBe(3)
  })

  it('restarts the rhythm at the press, ignoring a pending gravity counter', () => {
    const random = sequenceRandom('T', 'O')
    const pressed = startSoftDrop(tick(startGame(random), 900, random), random)
    expect(tick(pressed, 49, random).active.y).toBe(1)
  })

  it('ignores a repeated press while already held (no extra immediate step)', () => {
    const random = sequenceRandom('T', 'O')
    const pressed = startSoftDrop(startGame(random), random)
    expect(startSoftDrop(pressed, random)).toBe(pressed)
  })
})

describe('blocked soft-drop step locks the piece (SFT-04)', () => {
  it('locks at the immediate step, without point', () => {
    const after = startSoftDrop(stateWith(O_ON_FLOOR), sequenceRandom('I'))
    expect(occupiedBy(after.board, O_FLOOR_CELLS)).toEqual(['O', 'O', 'O', 'O'])
    expect(after.score).toBe(0)
  })

  it('locks at a soft-drop tick, counting only rows actually descended', () => {
    const pressed = startSoftDrop(stateWith({ type: 'O', x: 4, y: 17, rotation: 0 }), sequenceRandom())
    expect(pressed.score).toBe(1)
    const after = tick(pressed, 50, sequenceRandom('I'))
    expect(occupiedBy(after.board, O_FLOOR_CELLS)).toEqual(['O', 'O', 'O', 'O'])
    expect(after.score).toBe(1)
  })
})

describe('soft-drop release (SFT-05)', () => {
  it('resumes normal gravity, without point', () => {
    const random = sequenceRandom('T', 'O')
    const released = stopSoftDrop(startSoftDrop(startGame(random), random))
    expect(released.softDropping).toBe(false)
    expect(tick(released, 50, random).active.y).toBe(1)
    const after = tick(released, 1000, random)
    expect(after.active.y).toBe(2)
    expect(after.score).toBe(1)
  })

  it('returns the same state when not soft dropping', () => {
    const state = startGame(sequenceRandom('T', 'O'))
    expect(stopSoftDrop(state)).toBe(state)
  })
})

describe('AC-04.6 — hard drop (HRD-01, HRD-02, HRD-03)', () => {
  it('locks an O from rows 0–1 on rows 18–19 for 36 points', () => {
    const random = sequenceRandom('O', 'T', 'I')
    const after = hardDrop(startGame(random), random)
    expect(occupiedBy(after.board, O_FLOOR_CELLS)).toEqual(['O', 'O', 'O', 'O'])
    expect(after.score).toBe(36)
    expect(after.active).toEqual(spawnPiece('T'))
  })
})

describe('AC-04.7 — hard drop onto a stack (HRD-01)', () => {
  const board = boardFromGrid([...Array<string>(19).fill('..........'), '####..####'])
  const state = stateWith(spawnPiece('O'), board)

  it('lands the O on rows 18–19, columns 4–5', () => {
    expect(sortedBlocks(landingPiece(state))).toEqual(O_FLOOR_CELLS)
  })

  it('locks it there for 136 points (36 drop + 100 line, SCO-02); the completed row 19 is cleared and the O top row drops to 19 (CLR-03, CLR-04)', () => {
    const after = hardDrop(state, sequenceRandom('I'))
    const expected = createEmptyBoard().map((row, y) => (y === 19 ? row.map((_, x) => (x === 4 || x === 5 ? 'O' : null)) : row))
    expect(after.board).toEqual(expected)
    expect(after.score).toBe(136)
  })
})

describe('hard drop on a piece that cannot descend (HRD-04)', () => {
  it('locks it in place for 0 point', () => {
    const after = hardDrop(stateWith(O_ON_FLOOR), sequenceRandom('I'))
    expect(occupiedBy(after.board, O_FLOOR_CELLS)).toEqual(['O', 'O', 'O', 'O'])
    expect(after.score).toBe(0)
  })
})

describe('nothing happens after game over', () => {
  const over: GameState = { ...stateWith(O_ON_FLOOR), gameOver: true }

  it.each([
    ['tick', (s: GameState) => tick(s, 5000, sequenceRandom())],
    ['startSoftDrop', (s: GameState) => startSoftDrop(s, sequenceRandom())],
    ['hardDrop', (s: GameState) => hardDrop(s, sequenceRandom())],
  ] as const)('%s returns the same state without drawing', (_, action) => {
    expect(action(over)).toBe(over)
  })
})

describe('purity (specs/00-overview.md §7)', () => {
  it.each([
    ['tick', (s: GameState) => tick(s, 2500, sequenceRandom('I'))],
    ['startSoftDrop', (s: GameState) => startSoftDrop(s, sequenceRandom('I'))],
    ['hardDrop', (s: GameState) => hardDrop(s, sequenceRandom('I'))],
  ] as const)('%s does not mutate the input state', (_, action) => {
    const state = stateWith(O_ON_FLOOR)
    const snapshot = structuredClone(state)
    action(state)
    expect(state).toEqual(snapshot)
  })
})
