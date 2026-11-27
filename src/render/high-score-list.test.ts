import { describe, expect, it } from 'vitest'
import { renderHighScores } from './high-score-list'

function setup() {
  const elements = {
    list: { rows: [] as string[], replaceChildren: (...rows: string[]) => void (elements.list.rows = rows) },
    empty: { hidden: false },
    createRow: (text: string, highlighted: boolean) => (highlighted ? `*${text}` : text),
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

describe('results table on game over (INI-05)', () => {
  const entries = [
    { initials: 'AAA', score: 900 },
    { initials: 'ABC', score: 500 },
    { initials: 'ZZZ', score: 100 },
  ]

  it('INI-05 — highlights only the row of the new entry', () => {
    const elements = setup()
    renderHighScores(elements, entries, 1)
    expect(elements.list.rows).toEqual(['1. AAA 900', '*2. ABC 500', '3. ZZZ 100'])
  })

  it('highlights nothing without an index (home Top 10)', () => {
    const elements = setup()
    renderHighScores(elements, entries)
    expect(elements.list.rows.some((row) => row.startsWith('*'))).toBe(false)
  })
})
