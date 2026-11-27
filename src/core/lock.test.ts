import { describe, expect, it } from 'vitest'
import { createEmptyBoard } from './board'
import { startGame, type GameState } from './game'
import { hardDrop } from './gravity'
import { lockPiece, mergePiece } from './lock'
import { boardFromGrid, FIXTURE_OCCUPIED, sequenceRandom } from './test-helpers'

describe('merge on lock (LCK-02)', () => {
  it('turns each block of the piece into a cell holding its type, without mutating the board', () => {
    const board = createEmptyBoard()
    const merged = mergePiece(board, { type: 'O', x: 4, y: 18, rotation: 0 })
    const occupied: [number, number][] = []
    merged.forEach((row, y) => row.forEach((cell, x) => cell !== null && occupied.push([x, y])))
    expect(occupied).toEqual([[4, 18], [5, 18], [4, 19], [5, 19]])
    expect(merged[18]?.[4]).toBe('O')
    expect(board).toEqual(createEmptyBoard())
  })
})

describe('AC-01.5 end to end through a real lock (RNG-02, RNG-03, LCK-03)', () => {
  it('L, S, I → active L / next S, then after the L locks: active S / next I', () => {
    const random = sequenceRandom('L', 'S', 'I')
    const started = startGame(random)
    expect(started.active.type).toBe('L')
    expect(started.next).toBe('S')

    const after = hardDrop(started, random)
    expect(after.active).toEqual({ type: 'S', x: 3, y: 0, rotation: 0 })
    expect(after.next).toBe('I')
    expect(after.board[19]?.[3]).toBe('L')
    expect(after.gameOver).toBe(false)
    // CLR-06: the L completes no line, so level and lines stay unchanged.
    expect([after.level, after.lines]).toEqual([1, 0])
  })
})

describe('AC-08.3 — lock sequence ends with the spawn game-over check (LCK-03, SPN-04, GAM-03, GAM-04)', () => {
  it('sets gameOver when the next T overlaps (4,1) after a lock clearing no line; the T is not merged', () => {
    const started = startGame(sequenceRandom('O', 'T'))
    const state: GameState = {
      ...started,
      active: { type: 'O', x: 0, y: 18, rotation: 0 },
      board: boardFromGrid(['..........', '....#.....']),
    }
    const after = lockPiece(state, sequenceRandom('I'))
    expect(after.gameOver).toBe(true)
    expect(after.lines).toBe(0)
    expect(after.board[19]?.[0]).toBe('O')
    expect(after.board[1]?.[4]).toBe(FIXTURE_OCCUPIED)
    // GAM-04 — the other T spawn cells (4,0), (3,1), (5,1) stay empty.
    expect([after.board[0]?.[4], after.board[1]?.[3], after.board[1]?.[5]]).toEqual([null, null, null])
  })
})

describe('AC-08.4 — a cleared line frees the spawn zone (GAM-03, LCK-03)', () => {
  // The I (rotation 0, x 3, y 0) fills (3..6, 1); the next T spawns on (4,0), (3,1), (4,1), (5,1).
  const lockIOnRow1 = (row1: string) =>
    lockPiece(
      { ...startGame(sequenceRandom('I', 'T')), active: { type: 'I', x: 3, y: 0, rotation: 0 }, board: boardFromGrid(['..........', row1]) },
      sequenceRandom('O'),
    )

  it('the game continues when the lock completes row 1 (clear before the spawn check)', () => {
    const after = lockIOnRow1('###....###')
    expect(after.lines).toBe(1)
    expect(after.gameOver).toBe(false)
    expect(after.active).toEqual({ type: 'T', x: 3, y: 0, rotation: 0 })
  })

  it('control: the same lock without a complete row ends the game', () => {
    expect(lockIOnRow1('##.....###').gameOver).toBe(true)
  })
})
