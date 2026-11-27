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
    // HUD-01 contract: level and lines survive a lock unchanged until score-and-levels.
    expect([after.level, after.lines]).toEqual([1, 0])
  })
})

describe('lock sequence ends with the spawn game-over check (LCK-03, SPN-04)', () => {
  it('sets gameOver when the next piece overlaps the stack after the lock', () => {
    const started = startGame(sequenceRandom('O', 'T'))
    const state: GameState = {
      ...started,
      active: { type: 'O', x: 0, y: 18, rotation: 0 },
      board: boardFromGrid(['..........', '....#.....']),
    }
    const after = lockPiece(state, sequenceRandom('I'))
    expect(after.gameOver).toBe(true)
    expect(after.board[19]?.[0]).toBe('O')
    expect(after.board[1]?.[4]).toBe(FIXTURE_OCCUPIED)
  })
})
