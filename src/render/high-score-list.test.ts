import { describe, expect, it } from 'vitest'
import { renderHighScores } from './high-score-list'

function setup() {
  const elements = {
    list: { rows: [] as string[], replaceChildren: (...rows: string[]) => void (elements.list.rows = rows) },
    empty: { hidden: false },
    createRow: (text: string) => text,
  }
  return elements
}

describe('home Top 10 (STO-02, AC-09.1)', () => {
  it('AC-09.1 — an empty table shows « Aucun score » and an empty list', () => {
    const elements = setup()
    elements.list.rows = ['stale']
    renderHighScores(elements, [])
    expect(elements.empty.hidden).toBe(false)
    expect(elements.list.rows).toEqual([])
  })

  it('lists rank, initials and score in table order and hides « Aucun score »', () => {
    const elements = setup()
    renderHighScores(elements, [
      { initials: 'ABC', score: 12000 },
      { initials: '???', score: 300 },
    ])
    expect(elements.empty.hidden).toBe(true)
    expect(elements.list.rows).toEqual(['1. ABC 12000', '2. ??? 300'])
  })
})
