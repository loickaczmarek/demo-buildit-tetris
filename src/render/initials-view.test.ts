import { describe, expect, it } from 'vitest'
import { createInitialsView, formatLetters, formatRank, type InitialsViewElements } from './initials-view'

// Fake element counting writes (`hidden` and `textContent`).
function fakeElement() {
  const state = { hidden: false, textContent: '' as string | null, writes: 0 }
  return {
    state,
    get hidden() {
      return state.hidden
    },
    set hidden(value: boolean) {
      state.writes++
      state.hidden = value
    },
    get textContent() {
      return state.textContent
    },
    set textContent(value: string | null) {
      state.writes++
      state.textContent = value
    },
  }
}

function setup() {
  const elements = { slot: fakeElement(), rank: fakeElement(), letters: fakeElement(), scores: fakeElement(), actions: fakeElement() }
  const show = createInitialsView(elements satisfies InitialsViewElements)
  const visible = () => ({ slot: !elements.slot.hidden, scores: !elements.scores.hidden, actions: !elements.actions.hidden })
  const writes = () => Object.values(elements).reduce((sum, e) => sum + e.state.writes, 0)
  return { elements, show, visible, writes }
}

describe('rank and letters display (INI-01, INI-02)', () => {
  it('INI-01 — French ordinals: 1ᵉʳ, then 2ᵉ, 3ᵉ…', () => {
    expect(formatRank(1)).toBe('1ᵉʳ')
    expect(formatRank(3)).toBe('3ᵉ')
    expect(formatRank(10)).toBe('10ᵉ')
  })

  it('pads the typed letters with underscores', () => {
    expect(formatLetters('')).toBe('_ _ _')
    expect(formatLetters('AB')).toBe('A B _')
    expect(formatLetters('ABC')).toBe('A B C')
  })

  it('INI-01 — shows « Nouveau record : 3ᵉ ! » and the typed letters while typing', () => {
    const { elements, show } = setup()
    show({ rank: 3, letters: 'A', done: false })
    expect(elements.rank.textContent).toBe('Nouveau record : 3ᵉ !')
    expect(elements.letters.textContent).toBe('A _ _')
  })
})

describe('game-over visibility (GAM-06, INI-05)', () => {
  it('no qualification: no entry, no table, buttons right away (AC-08.6)', () => {
    const { show, visible } = setup()
    show(null)
    expect(visible()).toEqual({ slot: false, scores: false, actions: true })
  })

  it('typing: entry shown, table and buttons hidden', () => {
    const { show, visible } = setup()
    show({ rank: 2, letters: '', done: false })
    expect(visible()).toEqual({ slot: true, scores: false, actions: false })
  })

  it('INI-05 — recorded: table shown with the buttons, entry hidden', () => {
    const { show, visible } = setup()
    show({ rank: 2, letters: 'ABC', done: true })
    expect(visible()).toEqual({ slot: false, scores: true, actions: true })
  })

  it('writes only on change (called every frame)', () => {
    const { show, writes } = setup()
    show({ rank: 2, letters: 'A', done: false })
    const first = writes()
    show({ rank: 2, letters: 'A', done: false })
    expect(writes()).toBe(first)
    show({ rank: 2, letters: 'AB', done: false })
    expect(writes()).toBe(first + 1)
  })
})
