import { insertHighScore, MAX_HIGH_SCORES, type HighScoreEntry, type HighScoreTable } from '../core'

// STO-01
export const HIGH_SCORES_KEY = 'blockfall.highscores'

// STO-05 — the injectable storage interface (localStorage in the browser, fakes in tests).
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>

export type HighScoreStore = {
  readonly entries: () => HighScoreTable
  // Returns whether the entry entered the table (HSC-04).
  readonly record: (entry: HighScoreEntry) => boolean
}

const INITIALS = /^(?:[A-Z]{3}|\?\?\?)$/ // HSC-02 letters, or INI-04 `???`

function isEntry(value: unknown): value is HighScoreEntry {
  if (typeof value !== 'object' || value === null) return false
  const { initials, score, level, lines, date } = value as Record<string, unknown>
  return (
    typeof initials === 'string' &&
    INITIALS.test(initials) &&
    Number.isSafeInteger(score) &&
    (score as number) > 0 &&
    Number.isSafeInteger(level) &&
    (level as number) >= 1 &&
    Number.isSafeInteger(lines) &&
    (lines as number) >= 0 &&
    typeof date === 'string'
  )
}

// STO-03 — absent, unreadable or malformed data (not an array, more than 10
// entries, an invalid entry, not in HSC-01 order) is an empty table, whole.
export function parseHighScores(raw: string | null): HighScoreTable {
  if (raw === null) return []
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(data) || data.length > MAX_HIGH_SCORES || !data.every(isEntry)) return []
  const table: HighScoreEntry[] = data
  const sorted = table.every((entry, i) => (table[i - 1]?.score ?? Infinity) >= entry.score)
  return sorted ? table : []
}

// STO-04 — every storage access may throw (strict private mode, quota): the
// table then lives in memory for the session, silently. `null` = memory only.
export function createHighScoreStore(storage: KeyValueStorage | null): HighScoreStore {
  let table = load(storage)
  return {
    entries: () => table,
    record: (entry) => {
      const next = insertHighScore(table, entry)
      if (next === table) return false
      table = next // memory first, so a failed save keeps the session table
      try {
        storage?.setItem(HIGH_SCORES_KEY, JSON.stringify(table))
      } catch {
        // STO-04 — ignored: the table stays in memory.
      }
      return true
    },
  }
}

function load(storage: KeyValueStorage | null): HighScoreTable {
  try {
    return parseHighScores(storage?.getItem(HIGH_SCORES_KEY) ?? null)
  } catch {
    return []
  }
}

// STO-04 — the `localStorage` getter itself throws in some strict private modes.
export function browserStorage(): KeyValueStorage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
