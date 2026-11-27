import { describe, expect, it } from 'vitest'
import { createEmptyBoard, type Board } from './board'
import { startGame, type GameState } from './game'
import { hardDrop, landingPiece, startSoftDrop, tick } from './gravity'
import { lockPiece } from './lock'
import type { ActivePiece } from './pieces'
import { gravityIntervalForLevel, levelForLines } from './score'
import { boardFromGrid, sequenceRandom, sortedBlocks } from './test-helpers'

const EMPTY_ROW = '..........'
const ROW_MISSING_COLUMN_9 = '#########.'

// Vertical I filling column 9 on rows 16–19.
const VERTICAL_I: ActivePiece = { type: 'I', x: 7, y: 16, rotation: 1 }

type Counters = Pick<GameState, 'score' | 'level' | 'lines'>

// Started game (active T, next O) with the given board, active piece and counters.
function stateWith(board: Board, active: ActivePiece, counters: Partial<Counters> = {}): GameState {
  return { ...startGame(sequenceRandom('T', 'O')), board, active, ...counters }
}

// Bottom `count` rows full except column 9: the vertical I completes exactly them.
function boardCompletedByVerticalI(count: number): Board {
  return boardFromGrid([...Array<string>(20 - count).fill(EMPTY_ROW), ...Array<string>(count).fill(ROW_MISSING_COLUMN_9)])
}

function lockClearing(count: number, counters: Partial<Counters>): GameState {
  return lockPiece(stateWith(boardCompletedByVerticalI(count), VERTICAL_I, counters), sequenceRandom('L'))
}

function counters(state: GameState): Counters {
  return { score: state.score, level: state.level, lines: state.lines }
}

describe('fixture self-check', () => {
  it('the vertical I fills column 9 on rows 16–19', () => {
    expect(sortedBlocks(VERTICAL_I)).toEqual([[9, 16], [9, 17], [9, 18], [9, 19]])
  })
})

describe('AC-06.1 — initial state (SCO-01, LVL-01, LVL-02, SPD-01)', () => {
  it('starts with score 0, lines 0, level 1', () => {
    expect(counters(startGame(sequenceRandom('T', 'O')))).toEqual({ score: 0, level: 1, lines: 0 })
  })

  it('uses a 1 000 ms gravity interval: no step at 999 ms, one step at 1 000 ms', () => {
    expect(gravityIntervalForLevel(1)).toBe(1000)
    const random = sequenceRandom('T', 'O')
    const started = startGame(random)
    expect(tick(started, 999, random).active.y).toBe(started.active.y)
    expect(tick(started, 1000, random).active.y).toBe(started.active.y + 1)
  })
})

describe('AC-06.2 — one line at level 1 (SCO-02)', () => {
  it('scores 100', () => {
    expect(counters(lockClearing(1, { score: 0, level: 1, lines: 0 }))).toEqual({ score: 100, level: 1, lines: 1 })
  })
})

describe('AC-06.3 — four lines at level 3 (SCO-02)', () => {
  it('scores 2 400', () => {
    expect(counters(lockClearing(4, { score: 0, level: 3, lines: 20 }))).toEqual({ score: 2400, level: 3, lines: 24 })
  })
})

describe('AC-06.4 — multiplier applied before the level-up (SCO-02, LVL-03)', () => {
  it('8 lines, level 1, 3 lines cleared → score 500, lines 11, level 2', () => {
    expect(counters(lockClearing(3, { score: 0, level: 1, lines: 8 }))).toEqual({ score: 500, level: 2, lines: 11 })
  })
})

describe('AC-06.5 — level 2 reached (LVL-03, LVL-04, SPD-01)', () => {
  const after = lockClearing(1, { score: 0, level: 1, lines: 9 })

  it('moves to level 2 and the locking frame carries no time over to the next piece', () => {
    expect(after.level).toBe(2)
    expect(after.gravityElapsed).toBe(0)
  })

  it('the next piece falls at 900 ms per row: none at 899 ms, one at 900 ms', () => {
    expect(after.active).toEqual({ type: 'O', x: 4, y: 0, rotation: 0 })
    expect(tick(after, 899, sequenceRandom()).active.y).toBe(0)
    expect(tick(after, 900, sequenceRandom()).active.y).toBe(1)
  })
})

describe('AC-06.6 — speed cap (SPD-01, SPD-02)', () => {
  it('160 lines → level 17, interval 100 ms', () => {
    expect(levelForLines(160)).toBe(17)
    expect(gravityIntervalForLevel(17)).toBe(100)
  })

  it('one cleared line at level 17 earns 1 700 points', () => {
    expect(counters(lockClearing(1, { score: 0, level: 17, lines: 160 }))).toEqual({ score: 1700, level: 17, lines: 161 })
  })

  it('gravity at level 17: no step at 99 ms, one step at 100 ms', () => {
    const state = stateWith(createEmptyBoard(), { type: 'T', x: 3, y: 0, rotation: 0 }, { level: 17, lines: 160 })
    expect(tick(state, 99, sequenceRandom()).active.y).toBe(0)
    expect(tick(state, 100, sequenceRandom()).active.y).toBe(1)
  })
})

describe('SPD-01 table, SPD-02 clamp', () => {
  it.each([
    [1, 1000], [2, 900], [3, 800], [4, 700], [5, 600],
    [6, 500], [7, 450], [8, 400], [9, 350], [10, 300],
    [11, 250], [12, 200], [13, 150], [14, 120], [15, 100],
    [16, 100], [100, 100],
  ])('level %i → %i ms per row', (level, interval) => {
    expect(gravityIntervalForLevel(level)).toBe(interval)
  })
})

describe('LVL-03 level formula, no maximum', () => {
  it.each([
    [0, 1], [9, 1], [10, 2], [19, 2], [20, 3], [990, 100],
  ])('%i lines → level %i', (lines, level) => {
    expect(levelForLines(lines)).toBe(level)
  })
})

describe('SCO-02 two-line row', () => {
  it('two lines at level 1 score 300', () => {
    expect(counters(lockClearing(2, { score: 0, level: 1, lines: 0 }))).toEqual({ score: 300, level: 1, lines: 2 })
  })
})

describe('lock without a complete line (CLR-06, LVL-01)', () => {
  it('leaves score, lines and level unchanged', () => {
    const board = boardFromGrid([...Array<string>(19).fill(EMPTY_ROW), '########..'])
    const after = lockPiece(stateWith(board, VERTICAL_I, { score: 42, level: 3, lines: 25 }), sequenceRandom('L'))
    expect(counters(after)).toEqual({ score: 42, level: 3, lines: 25 })
  })
})

describe('SCO-05 — no score cap', () => {
  it('four lines at level 100 add 80 000 points', () => {
    expect(counters(lockClearing(4, { score: 5, level: 100, lines: 990 }))).toEqual({ score: 80005, level: 100, lines: 994 })
  })
})

describe('AC-06.7 — drop bonuses ignore the level (SCO-03, SCO-04)', () => {
  it('a hard drop over 10 rows completing no line adds 20 at level 5', () => {
    const board = boardFromGrid([...Array<string>(12).fill(EMPTY_ROW), ...Array<string>(8).fill('....##....')])
    const state = stateWith(board, { type: 'O', x: 4, y: 0, rotation: 0 }, { score: 7, level: 5, lines: 40 })
    expect(landingPiece(state).y - state.active.y).toBe(10)
    expect(counters(hardDrop(state, sequenceRandom('L')))).toEqual({ score: 27, level: 5, lines: 40 })
  })

  it('a soft drop of 3 rows adds 3 at level 5', () => {
    const state = stateWith(createEmptyBoard(), { type: 'T', x: 3, y: 0, rotation: 0 }, { score: 7, level: 5, lines: 40 })
    const after = tick(startSoftDrop(state, sequenceRandom()), 100, sequenceRandom())
    expect(after.active.y).toBe(3)
    expect(after.score).toBe(10)
  })
})

// SFT-01 — soft drop rhythm is min(50 ms, gravity). SPD-01 floors gravity at
// 100 ms, so the "gravity if shorter" branch is unreachable through the public
// API; the observable part is that 50 ms still wins over the fastest gravity.
describe('SFT-01 — soft drop rhythm at the fastest gravity (SPD-01)', () => {
  const state = stateWith(createEmptyBoard(), { type: 'T', x: 3, y: 0, rotation: 0 }, { level: 17, lines: 160 })

  it('soft drop at level 17 steps every 50 ms: press + 100 ms → 3 rows', () => {
    expect(tick(startSoftDrop(state, sequenceRandom()), 100, sequenceRandom()).active.y).toBe(3)
  })

  it('gravity alone at level 17 over the same 100 ms → 1 row', () => {
    expect(tick(state, 100, sequenceRandom()).active.y).toBe(1)
  })
})
