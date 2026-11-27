import { describe, expect, it } from 'vitest'
import { insertHighScore, MAX_HIGH_SCORES, qualifies, rankFor, type HighScoreEntry, type HighScoreTable } from './high-scores'

const entry = (initials: string, score: number): HighScoreEntry => ({ initials, score, level: 1, lines: 0, date: '2026-11-27T00:00:00.000Z' })

// Full table, descending, lowest = 5 000 (AC-09.4, AC-09.5).
const FULL: HighScoreTable = [50, 40, 30, 20, 15, 12, 10, 8, 6, 5].map((k, i) => entry(`A${String.fromCharCode(65 + i)}A`, k * 1000))

const summary = (table: HighScoreTable) => table.map((e) => `${e.initials}:${e.score}`)

describe('qualifies (HSC-04)', () => {
  it('AC-09.2 — a positive score qualifies when the table has fewer than 10 entries', () => {
    const table = [entry('AAA', 900), entry('BBB', 800), entry('CCC', 700), entry('DDD', 600)]
    expect(qualifies(table, 100)).toBe(true)
  })

  it('AC-09.3 — a zero score never qualifies, even on an empty table', () => {
    expect(qualifies([], 0)).toBe(false)
  })

  it('AC-09.4 — a full table needs strictly more than its lowest score', () => {
    expect(FULL).toHaveLength(MAX_HIGH_SCORES)
    expect(qualifies(FULL, 5000)).toBe(false)
    expect(qualifies(FULL, 5001)).toBe(true)
  })
})

describe('insertHighScore (HSC-01, HSC-03, HSC-05)', () => {
  it('inserts into an empty table', () => {
    expect(summary(insertHighScore([], entry('ABC', 100)))).toEqual(['ABC:100'])
  })

  it('AC-09.3 / AC-09.4 — a non-qualifying score leaves the table unchanged (same reference)', () => {
    const empty: HighScoreTable = []
    expect(insertHighScore(empty, entry('ABC', 0))).toBe(empty)
    expect(insertHighScore(FULL, entry('ABC', 5000))).toBe(FULL)
  })

  it('AC-09.5 — a new record on a full table keeps 10 entries in descending order and drops the 5 000', () => {
    const table = insertHighScore(FULL, entry('ABC', 12000))
    expect(table).toHaveLength(MAX_HIGH_SCORES)
    expect(table.map((e) => e.score)).toEqual([50000, 40000, 30000, 20000, 15000, 12000, 12000, 10000, 8000, 6000])
    expect(table.findIndex((e) => e.initials === 'ABC')).toBe(6)
    expect(table.some((e) => e.score === 5000)).toBe(false)
  })

  it('AC-09.6 — on equal scores the older entry stays ahead', () => {
    const table = insertHighScore([entry('AAA', 3000)], entry('BBB', 3000))
    expect(summary(table)).toEqual(['AAA:3000', 'BBB:3000'])
  })

  it('HSC-05 — on a tie at the bottom of a full table, the most recent entry is evicted', () => {
    const tiedBottom = [...FULL.slice(0, 8), entry('OLD', 5000), entry('NEW', 5000)]
    const table = insertHighScore(tiedBottom, entry('TOP', 60000))
    expect(table).toHaveLength(MAX_HIGH_SCORES)
    expect(summary(table).slice(-1)).toEqual(['OLD:5000'])
    expect(table.some((e) => e.initials === 'NEW')).toBe(false)
  })
})

describe('rankFor — rank shown during initials entry (INI-01, HSC-03, HSC-04)', () => {
  it('an empty table gives rank 1 to any positive score', () => {
    expect(rankFor([], 100)).toBe(1)
  })

  it('HSC-03 — a tie ranks after the equal scores', () => {
    expect(rankFor([entry('AAA', 3000), entry('BBB', 1000)], 3000)).toBe(2)
  })

  it('HSC-04 — a non-qualifying score has no rank', () => {
    expect(rankFor([], 0)).toBeNull()
    expect(rankFor(FULL, 5000)).toBeNull()
    expect(rankFor(FULL, 4000)).toBeNull()
  })

  it('AC-09.5 — 12 000 on a full table (lowest 5 000) ranks 7th, the position insertHighScore uses', () => {
    expect(rankFor(FULL, 12000)).toBe(7)
    const table = insertHighScore(FULL, entry('ABC', 12000))
    expect(table[7 - 1]?.initials).toBe('ABC')
  })

  it('the rank always equals the inserted position (ties included)', () => {
    const tied = [...FULL.slice(0, 8), entry('OLD', 5000), entry('NEW', 5000)]
    for (const score of [60000, 30000, 12000, 6000, 5001]) {
      const rank = rankFor(tied, score)
      expect(rank).not.toBeNull()
      expect(insertHighScore(tied, entry('XYZ', score))[(rank ?? 0) - 1]?.initials).toBe('XYZ')
    }
  })
})
