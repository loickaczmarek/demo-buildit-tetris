import { describe, expect, it } from 'vitest'
import type { HighScoreEntry } from '../core'
import { createHighScoreStore, HIGH_SCORES_KEY, parseHighScores, type KeyValueStorage } from './high-score-store'

const entry = (initials: string, score: number): HighScoreEntry => ({ initials, score, level: 2, lines: 12, date: '2026-11-27T10:00:00.000Z' })

// In-memory fake of localStorage recording writes.
function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  const writes: [string, string][] = []
  const storage: KeyValueStorage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      writes.push([key, value])
      data.set(key, value)
    },
  }
  return { storage, data, writes }
}

const throwingStorage: KeyValueStorage = {
  getItem: () => {
    throw new Error('SecurityError')
  },
  setItem: () => {
    throw new Error('QuotaExceededError')
  },
}

describe('parseHighScores (STO-03)', () => {
  it.each([
    ['absent', null],
    ['not JSON', '{pas du json'],
    ['null', 'null'],
    ['an object', '{}'],
    ['an invalid entry', JSON.stringify([{ ...entry('ABC', 100), initials: 'ab' }])],
    ['a non-positive score', JSON.stringify([entry('ABC', 0)])],
    ['more than 10 entries', JSON.stringify(Array.from({ length: 11 }, () => entry('ABC', 100)))],
    ['unsorted entries', JSON.stringify([entry('AAA', 100), entry('BBB', 200)])],
  ])('treats %s as an empty table', (_label, raw) => {
    expect(parseHighScores(raw)).toEqual([])
  })

  it('reads back a valid table (including ??? initials)', () => {
    const table = [entry('ABC', 200), entry('???', 200), entry('XYZ', 100)]
    expect(parseHighScores(JSON.stringify(table))).toEqual(table)
  })
})

describe('createHighScoreStore (STO-01..05)', () => {
  it('AC-09.1 — no saved data gives an empty table', () => {
    expect(createHighScoreStore(fakeStorage().storage).entries()).toEqual([])
  })

  it('AC-09.9 — a recorded score is saved as JSON under blockfall.highscores and survives a reload', () => {
    const { storage, writes } = fakeStorage()
    expect(createHighScoreStore(storage).record(entry('ABC', 1200))).toBe(true)
    expect(writes).toEqual([[HIGH_SCORES_KEY, JSON.stringify([entry('ABC', 1200)])]])
    expect(HIGH_SCORES_KEY).toBe('blockfall.highscores')
    expect(createHighScoreStore(storage).entries()).toEqual([entry('ABC', 1200)])
  })

  it('AC-09.10 — corrupt data gives an empty table and is replaced at the next save', () => {
    const { storage, data } = fakeStorage({ [HIGH_SCORES_KEY]: '{pas du json' })
    const store = createHighScoreStore(storage)
    expect(store.entries()).toEqual([])
    store.record(entry('ABC', 500))
    expect(JSON.parse(data.get(HIGH_SCORES_KEY) ?? '')).toEqual([entry('ABC', 500)])
  })

  it('AC-09.11 — a storage throwing on every access keeps the table in memory, without exception', () => {
    const store = createHighScoreStore(throwingStorage)
    expect(store.entries()).toEqual([])
    expect(store.record(entry('ABC', 700))).toBe(true)
    expect(store.entries()).toEqual([entry('ABC', 700)])
  })

  it('STO-04 — no storage at all works in memory', () => {
    const store = createHighScoreStore(null)
    store.record(entry('ABC', 300))
    expect(store.entries()).toEqual([entry('ABC', 300)])
  })

  it('HSC-04 — a non-qualifying score is not recorded nor saved', () => {
    const { storage, writes } = fakeStorage()
    const store = createHighScoreStore(storage)
    expect(store.record(entry('ABC', 0))).toBe(false)
    expect(store.entries()).toEqual([])
    expect(writes).toEqual([])
  })
})
