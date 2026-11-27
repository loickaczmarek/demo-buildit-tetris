import { describe, expect, it } from 'vitest'
import { actionForCode } from './key-map'

describe('AT-K1 — key map by KeyboardEvent.code (key table, INP-05)', () => {
  it.each([
    ['ArrowLeft', 'left'],
    ['ArrowRight', 'right'],
    ['ArrowDown', 'softDrop'],
    ['ArrowUp', 'rotateClockwise'],
    ['KeyX', 'rotateClockwise'],
    ['KeyZ', 'rotateCounterClockwise'],
    ['KeyW', 'rotateCounterClockwise'], // AZERTY Z key
    ['Space', 'hardDrop'],
  ])('maps %s to %s', (code, action) => {
    expect(actionForCode(code)).toBe(action)
  })

  it.each(['KeyA', 'Tab', 'F5', 'Enter', 'toString', 'constructor', '__proto__', ''])(
    'ignores the unlisted code %j (INP-05)',
    (code) => {
      expect(actionForCode(code)).toBeNull()
    },
  )
})
