// Thin DOM layer: filters and maps key events, blocks their default during
// play, and queues them for the loop. Game rules live in input-frame.ts.
import type { InputEvent } from './input-frame'
import { actionForCode } from './key-map'

export type KeyEventLike = Pick<KeyboardEvent, 'code' | 'repeat' | 'preventDefault'>

// Structural subset of `window` (tests pass a fake, no jsdom).
export type KeyboardTarget = {
  addEventListener(type: 'keydown' | 'keyup' | 'blur', listener: (event: KeyEventLike) => void): void
}

export function listenToKeyboard(target: KeyboardTarget, isPlaying: () => boolean): { drain(): InputEvent[] } {
  let queue: InputEvent[] = []
  target.addEventListener('keydown', (event) => {
    const action = actionForCode(event.code)
    if (!action) return // INP-05
    if (isPlaying()) event.preventDefault() // INP-04 — before the repeat filter: OS repeats would scroll too
    if (event.repeat) return // INP-03
    queue.push({ kind: 'press', action })
  })
  target.addEventListener('keyup', (event) => {
    const action = actionForCode(event.code)
    if (action) queue.push({ kind: 'release', action })
  })
  target.addEventListener('blur', () => queue.push({ kind: 'releaseAll' })) // INP-07
  return {
    // INP-02 — the loop takes every event queued since the last frame.
    drain() {
      const drained = queue
      queue = []
      return drained
    },
  }
}

const START_CODES = ['Enter', 'NumpadEnter']

// GAM-01, GAM-07 — Enter starts / replays. Not a GameAction: it stays out of
// the key table and of the game-event queue. No preventDefault: Enter has no
// scroll default, and a focused button's native Enter→click is collapsed by
// the app state machine (a start during play is a no-op).
export function listenToStartKey(target: KeyboardTarget, onStart: () => void): void {
  target.addEventListener('keydown', (event) => {
    if (START_CODES.includes(event.code) && !event.repeat) onStart()
  })
}
