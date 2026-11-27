// Spec 09 ranking rules (HSC-01..05): pure, no storage and no clock — the
// entry date is supplied by the caller. Persistence lives in src/storage/.

// HSC-01
export const MAX_HIGH_SCORES = 10

// HSC-02 — `date` is an ISO string chosen by the caller (the core has no clock).
export type HighScoreEntry = {
  readonly initials: string
  readonly score: number
  readonly level: number
  readonly lines: number
  readonly date: string
}

// Always sorted by HSC-01 / HSC-03 order: the last entry is the lowest score.
export type HighScoreTable = readonly HighScoreEntry[]

// HSC-04 — strictly positive, and room left or strictly above the lowest score.
export function qualifies(table: HighScoreTable, score: number): boolean {
  const lowest = table.at(-1)?.score ?? 0
  return score > 0 && (table.length < MAX_HIGH_SCORES || score > lowest)
}

// HSC-03 — the new entry goes after every entry with the same score, so on a
// full table the removed last entry is the lowest and, among ties, the most
// recent (HSC-05). Shared by rankFor and insertHighScore, so the rank shown
// during initials entry is always the inserted position.
function insertionIndex(table: HighScoreTable, score: number): number {
  const index = table.findIndex((existing) => existing.score < score)
  return index === -1 ? table.length : index
}

// INI-01 — 1-based rank the score would take, `null` when it does not qualify (HSC-04).
export function rankFor(table: HighScoreTable, score: number): number | null {
  return qualifies(table, score) ? insertionIndex(table, score) + 1 : null
}

// A non-qualifying score returns the same table reference.
export function insertHighScore(table: HighScoreTable, entry: HighScoreEntry): HighScoreTable {
  if (!qualifies(table, entry.score)) return table
  const at = insertionIndex(table, entry.score)
  return [...table.slice(0, at), entry, ...table.slice(at)].slice(0, MAX_HIGH_SCORES)
}
