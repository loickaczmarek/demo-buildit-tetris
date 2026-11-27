import { describe, expect, it } from 'vitest'
import { startGame } from '../core'
import { sequenceRandom } from '../core/test-helpers'
import { createHud } from './hud'

// Fake element counting textContent writes.
function fakeText() {
  let value: string | null = ''
  const element = {
    writes: 0,
    get textContent() {
      return value
    },
    set textContent(next: string | null) {
      element.writes++
      value = next
    },
  }
  return element
}

describe('HUD (HUD-01)', () => {
  const initial = startGame(sequenceRandom('T', 'O'))

  it('shows score, level and lines at 0 / 1 / 0', () => {
    const elements = { score: fakeText(), level: fakeText(), lines: fakeText() }
    createHud(elements)(initial)
    expect([elements.score.textContent, elements.level.textContent, elements.lines.textContent]).toEqual(['0', '1', '0'])
  })

  it('rewrites only the values that changed', () => {
    const elements = { score: fakeText(), level: fakeText(), lines: fakeText() }
    const hud = createHud(elements)
    hud(initial)
    hud(initial)
    expect([elements.score.writes, elements.level.writes, elements.lines.writes]).toEqual([1, 1, 1])

    hud({ ...initial, score: 40 })
    expect(elements.score.textContent).toBe('40')
    expect([elements.score.writes, elements.level.writes, elements.lines.writes]).toEqual([2, 1, 1])
  })
})
