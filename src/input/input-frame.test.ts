import { describe, expect, it } from 'vitest'
import { createEmptyBoard, startGame, type ActivePiece, type GameState, type PieceType } from '../core'
import { boardFromGrid, sequenceRandom } from '../core/test-helpers'
import type { GameAction } from './key-map'
import { ARR_MS, DAS_MS, applyInputFrame, initialInputState, updateFrame, type Frame, type InputEvent } from './input-frame'

// Time is injected: each "frame" is (queued events, elapsed ms). Per the
// timing convention, the frame applying a press counts towards its DAS.
const T_FAR_FROM_WALLS: ActivePiece = { type: 'T', x: 1, y: 5, rotation: 0 }
const START_X = T_FAR_FROM_WALLS.x

function frameWith(game: Partial<GameState> = {}, ...draws: PieceType[]): { frame: Frame; random: () => number } {
  const random = sequenceRandom('T', 'O', ...draws)
  return { frame: { game: { ...startGame(random), active: T_FAR_FROM_WALLS, ...game }, input: initialInputState }, random }
}

const press = (action: GameAction): InputEvent => ({ kind: 'press', action })
const release = (action: GameAction): InputEvent => ({ kind: 'release', action })
const slices = (count: number, ms: number): number[] => Array.from({ length: count }, () => ms)

function driver(initial: Frame, random: () => number) {
  let frame = initial
  const step = (events: InputEvent[], elapsedMs = 0) => {
    frame = applyInputFrame(frame, events, elapsedMs, random)
    return frame
  }
  const feed = (elapsed: number[]) => elapsed.forEach((ms) => step([], ms))
  // Press the action in a first frame, then feed the remaining slices.
  const hold = (action: GameAction, [first = 0, ...rest]: number[]) => {
    step([press(action)], first)
    feed(rest)
    return frame
  }
  return { step, feed, hold, get frame() { return frame } }
}

function movedAfterHoldingRight(elapsed: number[]): number {
  const { frame, random } = frameWith()
  return driver(frame, random).hold('right', elapsed).game.active.x - START_X
}

describe('repeat parameters (spec "Paramètres")', () => {
  it('uses DAS 170 ms and ARR 50 ms', () => {
    expect([DAS_MS, ARR_MS]).toEqual([170, 50])
  })
})

describe('AC-03.1 — immediate move (DAS-01, INP-02)', () => {
  it('moves the piece one column right in the next frame, even with 0 ms elapsed', () => {
    expect(movedAfterHoldingRight([0])).toBe(1)
  })

  it('moves left the same way', () => {
    const { frame, random } = frameWith()
    expect(driver(frame, random).hold('left', [0]).game.active.x).toBe(START_X - 1)
  })
})

describe('AC-03.2 — no repeat before DAS (DAS-02)', () => {
  it('has moved 1 column after 160 ms held in 16 ms slices', () => {
    expect(movedAfterHoldingRight(slices(10, 16))).toBe(1)
  })
})

describe('AC-03.3 — repeat after DAS (DAS-02, DAS-03)', () => {
  it('has moved 3 columns after 220 ms (1 immediate + 1 at DAS + 1 ARR)', () => {
    expect(movedAfterHoldingRight([100, 100, 20])).toBe(3)
  })

  it.each([
    [[100, 69], 1],
    [[100, 70], 2],
    [[100, 100, 19], 2],
    [[100, 100, 20], 3],
  ])('at the boundaries: %j ms held → %i columns', (elapsed, columns) => {
    expect(movedAfterHoldingRight(elapsed)).toBe(columns)
  })
})

describe('AC-03.4 — frame-rate independence (DAS-03, NFR-04)', () => {
  it('travels the same 4 columns in 270 ms at 60 Hz and 144 Hz', () => {
    expect(movedAfterHoldingRight([...slices(16, 16), 14])).toBe(4)
    expect(movedAfterHoldingRight([...slices(38, 7), 4])).toBe(4)
  })

  it('applies 2 moves when one 100 ms frame covers two ARR intervals', () => {
    expect(movedAfterHoldingRight([100, 70])).toBe(2)
    expect(movedAfterHoldingRight([100, 70, 100])).toBe(4)
  })
})

describe('AC-03.6 — no press lost (INP-02, NFR-02)', () => {
  it('applies 3 press/release of → arriving between two frames as 3 columns', () => {
    const { frame, random } = frameWith()
    const events = [1, 2, 3].flatMap(() => [press('right'), release('right')])
    expect(driver(frame, random).step(events).game.active.x).toBe(START_X + 3)
  })

  it('applies queued events in arrival order', () => {
    // ← then rotate then → : the T rotates at x-1 then shifts back.
    const { frame, random } = frameWith()
    const after = driver(frame, random).step([press('left'), release('left'), press('rotateClockwise'), press('right')])
    expect(after.game.active).toEqual({ type: 'T', x: START_X, y: 5, rotation: 1 })
  })
})

describe('AC-03.7 — last direction wins (DAS-04)', () => {
  it('goes right when → is pressed while ← is held, then left again with a new cycle on → release', () => {
    const { frame, random } = frameWith({ active: { type: 'T', x: 4, y: 5, rotation: 0 } })
    const run = driver(frame, random)
    run.hold('left', [100, 100]) // 1 immediate + DAS + 0 ARR (30 ms charged) → x = 2
    expect(run.frame.game.active.x).toBe(2)
    run.step([press('right')], 100) // immediate right, no left repeat
    expect(run.frame.game.active.x).toBe(3)
    run.feed([70]) // right DAS
    expect(run.frame.game.active.x).toBe(4)
    run.feed([50]) // right ARR
    expect(run.frame.game.active.x).toBe(5)
    run.step([release('right')], 100) // left: new cycle, immediate move only
    expect(run.frame.game.active.x).toBe(4)
    run.feed([69])
    expect(run.frame.game.active.x).toBe(4)
    run.feed([1]) // DAS reached again
    expect(run.frame.game.active.x).toBe(3)
  })

  it('keeps the active repeat when the non-active direction is released', () => {
    const { frame, random } = frameWith()
    const run = driver(frame, random)
    run.step([press('left'), press('right')]) // left then right: x = START_X
    run.feed([100, 69])
    run.step([release('left')], 1) // right DAS reached, no new cycle
    expect(run.frame.game.active.x).toBe(START_X + 1)
  })

  it('ignores the release of a key that is not held and a duplicate press', () => {
    const { frame, random } = frameWith()
    const run = driver(frame, random)
    run.step([release('right'), press('right'), press('right')], 100)
    expect(run.frame.game.active.x).toBe(START_X + 1)
    run.feed([69]) // the duplicate press did not restart the DAS
    expect(run.frame.game.active.x).toBe(START_X + 1)
    run.feed([1])
    expect(run.frame.game.active.x).toBe(START_X + 2)
  })
})

describe('AC-03.8 — focus loss (INP-07, SFT-05)', () => {
  it('stops the repeat and the soft drop on releaseAll', () => {
    const { frame, random } = frameWith()
    const run = driver(frame, random)
    run.step([press('softDrop'), press('right')], 100)
    run.feed([100, 50]) // repeat running: 1 + DAS + ARR
    expect(run.frame.game.softDropping).toBe(true)
    const x = run.frame.game.active.x
    run.step([{ kind: 'releaseAll' }])
    run.feed(slices(10, 100))
    expect(run.frame.game.active.x).toBe(x)
    expect(run.frame.game.softDropping).toBe(false)
    expect(run.frame.input.held).toEqual([])
  })
})

describe('AC-03.10 — rotations and hard drop are not repeated (INP-03, key table)', () => {
  it.each([
    ['rotateClockwise', 1],
    ['rotateCounterClockwise', 3],
  ] as const)('%s held for 1 s rotates exactly once', (action, rotation) => {
    const { frame, random } = frameWith()
    const after = driver(frame, random).hold(action, slices(10, 100))
    expect(after.game.active.rotation).toBe(rotation)
  })

  it('hard drop held for 1 s drops a single piece', () => {
    const { frame, random } = frameWith({}, 'I') // one extra draw only: a second drop would throw
    const after = driver(frame, random).hold('hardDrop', slices(10, 100))
    expect(after.game.board.flat().filter((cell) => cell !== null)).toHaveLength(4)
    expect(after.game.active.type).toBe('O')
  })
})

describe('AT-K2 — inputs before gravity (INP-02)', () => {
  it('locks the piece in the shifted column when a → press and a locking tick share a frame', () => {
    const { frame, random } = frameWith({ active: { type: 'O', x: 4, y: 18, rotation: 0 }, gravityElapsed: 999 }, 'I')
    const after = updateFrame(frame, [press('right')], 1, random)
    expect([after.game.board[19]?.[5], after.game.board[19]?.[6], after.game.board[19]?.[4]]).toEqual(['O', 'O', null])
  })

  it('applies gravity to the game after the inputs', () => {
    const { frame, random } = frameWith({ gravityElapsed: 950 })
    const after = updateFrame(frame, [press('right')], 50, random)
    expect(after.game.active).toMatchObject({ x: START_X + 1, y: 6 })
  })
})

describe('AT-K3 — soft drop wiring (SFT-02, SFT-05)', () => {
  it('starts the soft drop once on ↓ press and stops it on release', () => {
    const { frame, random } = frameWith()
    const run = driver(frame, random)
    run.step([press('softDrop'), press('softDrop')])
    expect(run.frame.game).toMatchObject({ softDropping: true, score: 1 })
    expect(run.frame.game.active.y).toBe(6)
    run.step([release('softDrop')])
    expect(run.frame.game.softDropping).toBe(false)
  })
})

describe('AT-K4 — repeat through collision (DAS-05)', () => {
  it('keeps the repeat running against an obstacle and resumes at ARR once it is gone', () => {
    const wall = boardFromGrid(['......#...', '......#...', '......#...', '......#...'])
    const { frame, random } = frameWith({ board: wall, active: { type: 'O', x: 4, y: 0, rotation: 0 } })
    const run = driver(frame, random)
    run.hold('right', [0, 100, 70, 50]) // immediate, DAS, ARR: all refused
    expect(run.frame.game.active.x).toBe(4)
    const freed = { ...run.frame, game: { ...run.frame.game, board: createEmptyBoard() } }
    const after = applyInputFrame(freed, [], 50, random)
    expect(after.game.active.x).toBe(5) // one ARR, no new DAS
  })
})

describe('AT-K5 — repeat across spawn (DAS-06)', () => {
  it('moves the new piece at the ARR rhythm with no new DAS', () => {
    const { frame, random } = frameWith({}, 'I')
    const run = driver(frame, random)
    run.hold('right', [0, 100, 70]) // DAS reached
    run.step([press('hardDrop')], 50) // lock + spawn of O (x = 4), then one ARR
    expect(run.frame.game.active).toMatchObject({ type: 'O', x: 5 })
  })
})

describe('AT-K6 — not playing (INP-06 partial)', () => {
  it('changes nothing in the game when gameOver, but still tracks held keys', () => {
    const { frame, random } = frameWith({ gameOver: true })
    const run = driver(frame, random)
    run.step([press('right'), press('rotateClockwise'), press('hardDrop'), press('softDrop')], 100)
    run.feed(slices(5, 100))
    expect(run.frame.game).toBe(frame.game)
    expect(run.frame.input.held).toEqual(['right', 'rotateClockwise', 'hardDrop', 'softDrop'])
  })
})
