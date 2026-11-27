import { describe, expect, it } from 'vitest'
import { startGame, tick, type GameState } from '../core'
import { sequenceRandom } from '../core/test-helpers'
import { createHud } from '../render/hud'
import { clampFrameDelta, MAX_FRAME_DELTA_MS, startGameLoop } from './game-loop'
import loopSource from './game-loop.ts?raw'

// Fake rAF + manual clock: the loop is driven frame by frame, no real timer.
function harness<S>(initialState: S, update: (state: S, elapsedMs: number) => S) {
  let time = 0
  const pending: (() => void)[] = []
  const rendered: S[] = []
  const calls: string[] = []
  startGameLoop({
    initialState,
    update: (state, elapsedMs) => {
      calls.push(`update:${elapsedMs}`)
      return update(state, elapsedMs)
    },
    render: (state) => {
      calls.push('render')
      rendered.push(state)
    },
    requestFrame: (callback) => {
      pending.push(callback)
    },
    now: () => time,
  })
  const frame = (deltaMs: number) => {
    time += deltaMs
    const callback = pending.shift()
    if (!callback) throw new Error('no frame requested')
    callback()
  }
  return { pending, rendered, calls, frame, last: () => rendered[rendered.length - 1] as S }
}

function level1Game(): GameState {
  return startGame(sequenceRandom('T', 'O')) // T on an empty board: no lock within 1 s
}

const realTick = (state: GameState, elapsedMs: number) => tick(state, elapsedMs, sequenceRandom())

const stripComments = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')

describe('rAF-driven loop (NFR-05)', () => {
  it('renders at start, then on each frame updates, renders and requests exactly one next frame', () => {
    const loop = harness(0, (state) => state + 1)
    expect(loop.calls).toEqual(['render'])
    expect(loop.pending).toHaveLength(1)

    loop.frame(16)
    loop.frame(16)
    expect(loop.calls).toEqual(['render', 'update:16', 'render', 'update:16', 'render'])
    expect(loop.rendered).toEqual([0, 1, 2])
    expect(loop.pending).toHaveLength(1)
  })

  it('uses neither setInterval nor setTimeout', () => {
    expect(stripComments(loopSource)).not.toMatch(/\b(?:setInterval|setTimeout)\b/)
  })
})

describe('frame delta capped at 100 ms (NFR-06, INP-08)', () => {
  it('caps the delta, and never passes a negative one', () => {
    expect(MAX_FRAME_DELTA_MS).toBe(100)
    expect(clampFrameDelta(5000)).toBe(100)
    expect(clampFrameDelta(100)).toBe(100)
    expect(clampFrameDelta(99)).toBe(99)
    expect(clampFrameDelta(-5)).toBe(0)
  })

  it('after a 5 000 ms gap the core receives 100 ms', () => {
    const loop = harness(level1Game(), realTick)
    loop.frame(5000)
    expect(loop.calls).toEqual(['render', 'update:100', 'render'])
    expect(loop.last().active.y).toBe(0)
  })

  it('a 5 000 ms gap moves the piece down at most one row at level 1', () => {
    const loop = harness<GameState>({ ...level1Game(), gravityElapsed: 950 }, realTick)
    loop.frame(5000)
    expect(loop.last().active.y).toBe(1)
  })
})

describe('time-based gravity through the loop (NFR-04)', () => {
  it.each([
    { frameMs: 16, framesBefore: 62 },
    { frameMs: 7, framesBefore: 142 },
  ])('$frameMs ms frames: exactly one row after 1 000 ms, not before', ({ frameMs, framesBefore }) => {
    const loop = harness(level1Game(), realTick)
    for (let i = 0; i < framesBefore; i++) loop.frame(frameMs)
    expect(frameMs * framesBefore).toBeLessThan(1000)
    expect(loop.last().active.y).toBe(0)

    loop.frame(frameMs)
    expect(frameMs * (framesBefore + 1)).toBeGreaterThanOrEqual(1000)
    expect(loop.last().active.y).toBe(1)
  })
})

describe('HUD updated on the same frame as the state change (HUD-01)', () => {
  it('shows the new score after the frame that changed it', () => {
    const score = { textContent: '' as string | null }
    const hud = createHud({ score, level: { textContent: '' }, lines: { textContent: '' } })
    let time = 0
    let pending: (() => void) | undefined
    startGameLoop<GameState>({
      initialState: level1Game(),
      update: (state) => ({ ...state, score: 40 }),
      render: hud,
      requestFrame: (callback) => {
        pending = callback
      },
      now: () => time,
    })
    expect(score.textContent).toBe('0')
    time += 16
    pending?.()
    expect(score.textContent).toBe('40')
  })
})
