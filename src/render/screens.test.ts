import { describe, expect, it } from 'vitest'
import { startGame } from '../core'
import { sequenceRandom } from '../core/test-helpers'
import { createScreens } from './screens'

// Fake overlay counting `hidden` writes.
function fakeOverlay() {
  let value = false
  const overlay = {
    writes: 0,
    get hidden() {
      return value
    },
    set hidden(next: boolean) {
      overlay.writes++
      value = next
    },
  }
  return overlay
}

function setup() {
  const elements = {
    home: fakeOverlay(),
    gameOver: fakeOverlay(),
    final: { score: { textContent: '' }, level: { textContent: '' }, lines: { textContent: '' } },
  }
  return { elements, show: createScreens(elements) }
}

const frame = { game: { ...startGame(sequenceRandom('T', 'O')), score: 4200, level: 4, lines: 30 } }

describe('screens (GAM-01, GAM-05)', () => {
  it('home: shows the home overlay, hides game over', () => {
    const { elements, show } = setup()
    show({ screen: 'home' })
    expect([elements.home.hidden, elements.gameOver.hidden]).toEqual([false, true])
  })

  it('playing: hides both overlays', () => {
    const { elements, show } = setup()
    show({ screen: 'playing', frame })
    expect([elements.home.hidden, elements.gameOver.hidden]).toEqual([true, true])
  })

  it('game over: shows the final score, level and lines', () => {
    const { elements, show } = setup()
    show({ screen: 'gameOver', frame })
    expect([elements.home.hidden, elements.gameOver.hidden]).toEqual([true, false])
    const { score, level, lines } = elements.final
    expect([score.textContent, level.textContent, lines.textContent]).toEqual(['4200', '4', '30'])
  })

  it('writes the overlays only when the screen changes', () => {
    const { elements, show } = setup()
    show({ screen: 'playing', frame })
    show({ screen: 'playing', frame })
    expect([elements.home.writes, elements.gameOver.writes]).toEqual([1, 1])
  })
})
