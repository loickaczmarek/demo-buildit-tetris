import { describe, expect, it } from 'vitest'
import { listenToKeyboard, listenToStartKey, type KeyEventLike, type KeyboardTarget } from './keyboard'

// Fake window: records listeners so tests dispatch events by hand (no jsdom).
function fakeTarget() {
  const listeners = new Map<string, (event: KeyEventLike) => void>()
  const target: KeyboardTarget = {
    addEventListener: (type: string, listener: (event: KeyEventLike) => void) => {
      listeners.set(type, listener)
    },
  }
  const dispatch = (type: 'keydown' | 'keyup', code: string, repeat = false) => {
    let prevented = 0
    listeners.get(type)?.({ code, repeat, preventDefault: () => void prevented++ })
    return prevented
  }
  const blur = () => listeners.get('blur')?.({ code: '', repeat: false, preventDefault: () => {} })
  return { target, dispatch, blur }
}

function setup(playing = true) {
  const fake = fakeTarget()
  const keyboard = listenToKeyboard(fake.target, () => playing)
  return { ...fake, keyboard }
}

describe('keydown / keyup queue (INP-01, INP-02)', () => {
  it('queues mapped presses and releases in arrival order, and drain empties the queue', () => {
    const { dispatch, keyboard } = setup()
    dispatch('keydown', 'ArrowRight')
    dispatch('keyup', 'ArrowRight')
    dispatch('keydown', 'KeyW')
    expect(keyboard.drain()).toEqual([
      { kind: 'press', action: 'right' },
      { kind: 'release', action: 'right' },
      { kind: 'press', action: 'rotateCounterClockwise' },
    ])
    expect(keyboard.drain()).toEqual([])
  })

  it('ignores unmapped keys (INP-05)', () => {
    const { dispatch, keyboard } = setup()
    dispatch('keydown', 'KeyA')
    dispatch('keyup', 'Tab')
    expect(keyboard.drain()).toEqual([])
  })

  it('queues events even when not playing: the input frame decides (INP-06)', () => {
    const { dispatch, keyboard } = setup(false)
    dispatch('keydown', 'ArrowLeft')
    expect(keyboard.drain()).toEqual([{ kind: 'press', action: 'left' }])
  })
})

describe('AC-03.5 — OS repeat ignored (INP-03, INP-04)', () => {
  it('queues no press for repeat keydowns but still prevents their default', () => {
    const { dispatch, keyboard } = setup()
    dispatch('keydown', 'ArrowRight')
    expect(dispatch('keydown', 'ArrowRight', true)).toBe(1)
    expect(dispatch('keydown', 'ArrowRight', true)).toBe(1)
    expect(keyboard.drain()).toEqual([{ kind: 'press', action: 'right' }])
  })
})

describe('AC-03.8 — focus loss (INP-07)', () => {
  it('queues a releaseAll on window blur', () => {
    const { dispatch, blur, keyboard } = setup()
    dispatch('keydown', 'ArrowRight')
    blur()
    expect(keyboard.drain()).toEqual([{ kind: 'press', action: 'right' }, { kind: 'releaseAll' }])
  })
})

describe('AC-03.9 — no page scroll (INP-04, NFR-07)', () => {
  const GAME_CODES = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space', 'KeyX', 'KeyZ', 'KeyW']

  it.each(GAME_CODES)('prevents the default of %s during play, OS repeats included', (code) => {
    const { dispatch } = setup()
    expect(dispatch('keydown', code)).toBe(1)
    expect(dispatch('keydown', code, true)).toBe(1)
  })

  it.each(['KeyA', 'Tab', 'F5'])('leaves the unmapped key %s untouched', (code) => {
    const { dispatch } = setup()
    expect(dispatch('keydown', code)).toBe(0)
  })

  it.each(GAME_CODES)('leaves %s untouched while not playing', (code) => {
    const { dispatch } = setup(false)
    expect(dispatch('keydown', code)).toBe(0)
  })
})

describe('AC-08.2, GAM-07 — Enter starts / replays', () => {
  function setupStart() {
    const fake = fakeTarget()
    let starts = 0
    listenToStartKey(fake.target, () => void starts++)
    return { ...fake, starts: () => starts }
  }

  it.each(['Enter', 'NumpadEnter'])('%s calls onStart once', (code) => {
    const { dispatch, starts } = setupStart()
    dispatch('keydown', code)
    expect(starts()).toBe(1)
  })

  it('ignores OS repeats of a held Enter (INP-03)', () => {
    const { dispatch, starts } = setupStart()
    dispatch('keydown', 'Enter', true)
    expect(starts()).toBe(0)
  })

  it.each(['Space', 'ArrowDown', 'KeyA'])('ignores %s', (code) => {
    const { dispatch, starts } = setupStart()
    dispatch('keydown', code)
    dispatch('keyup', 'Enter')
    expect(starts()).toBe(0)
  })

  it('Enter is not a game key (INP-05: never queued as a game event)', () => {
    const { dispatch, keyboard } = setup()
    dispatch('keydown', 'Enter')
    expect(keyboard.drain()).toEqual([])
  })
})
