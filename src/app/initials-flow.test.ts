// End-to-end initials flow through the app layer and a real store (test-only
// import of src/storage/): game over → rank → typing → record.
import { describe, expect, it } from 'vitest'
import { MAX_HIGH_SCORES, rankFor, startGame, type HighScoreEntry } from '../core'
import { sequenceRandom } from '../core/test-helpers'
import { initialInputState } from '../input'
import { createHighScoreStore, HIGH_SCORES_KEY, type HighScoreStore, type KeyValueStorage } from '../storage'
import { beginInitialsEntry, completedEntry, updateApp, type AppCommand, type AppState } from './app-state'

const neverDraws = () => {
  throw new Error('no piece may be drawn')
}

const entry = (initials: string, score: number): HighScoreEntry => ({ initials, score, level: 1, lines: 0, date: '2026-11-27T00:00:00.000Z' })

// Full table, lowest = 5 000 (AC-09.5).
const FULL = [50, 40, 30, 20, 15, 12, 10, 8, 6, 5].map((k, i) => entry(`A${String.fromCharCode(65 + i)}A`, k * 1000))

function storageWith(raw: string | null): KeyValueStorage {
  let data = raw
  return { getItem: () => data, setItem: (_key, value) => void (data = value) }
}

// What main.ts does: open the entry at game over, play the commands, record on completion.
function playGameOver(store: HighScoreStore, score: number, commands: readonly AppCommand[]) {
  const over: AppState = {
    screen: 'gameOver',
    entry: null,
    frame: { game: { ...startGame(sequenceRandom('T', 'O')), score, level: 3, lines: 20, gameOver: true }, input: initialInputState },
  }
  const opened = beginInitialsEntry(over, rankFor(store.entries(), score))
  const next = updateApp(opened, commands, [], 16, neverDraws)
  const done = completedEntry(opened, next)
  if (done) store.record({ ...entry(done.letters, score), level: 3, lines: 20 })
  return { opened, done }
}

const typed = (...keys: string[]): AppCommand[] => [...keys.map((letter) => ({ letter })), 'start']

describe('AC-09.5 end to end — ABC with a full table (HSC-01, HSC-05, INI-01, INI-05)', () => {
  it('12 000 on a full table: rank 7 shown, ABC recorded at that row, 10 entries, 5 000 gone', () => {
    const store = createHighScoreStore(storageWith(JSON.stringify(FULL)))
    const { opened, done } = playGameOver(store, 12000, typed('a', 'b', 'c'))
    expect(opened.entry).toEqual({ rank: 7, letters: '', done: false })
    expect(done).toEqual({ rank: 7, letters: 'ABC', done: true })
    const table = store.entries()
    expect(table).toHaveLength(MAX_HIGH_SCORES)
    expect(table.map((e) => e.score)).toEqual([...table.map((e) => e.score)].sort((a, b) => b - a))
    expect(table[7 - 1]).toMatchObject({ initials: 'ABC', score: 12000 })
    expect(table.some((e) => e.score === 5000)).toBe(false)
  })

  it('AC-09.8 — Escape records ??? in the stored table', () => {
    const storage = storageWith(null)
    playGameOver(createHighScoreStore(storage), 300, ['skip'])
    expect(JSON.parse(storage.getItem(HIGH_SCORES_KEY) ?? '[]')).toMatchObject([{ initials: '???', score: 300 }])
  })

  it('AC-09.3 / AC-09.4 — a non-qualifying score opens no entry and records nothing', () => {
    const store = createHighScoreStore(storageWith(JSON.stringify(FULL)))
    const { opened, done } = playGameOver(store, 5000, [])
    expect(opened.entry).toBeNull()
    expect(done).toBeNull()
    expect(store.entries()).toEqual(FULL)
  })

  it('AC-09.11 — with a throwing storage the entry is still recorded in memory', () => {
    const throwing: KeyValueStorage = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    const store = createHighScoreStore(throwing)
    playGameOver(store, 800, typed('x', 'y', 'z'))
    expect(store.entries()).toMatchObject([{ initials: 'XYZ', score: 800 }])
  })
})
