import type { HighScoreEntry } from '../core'
import type { Overlay } from './screens'

// Structural DOM subsets (HTMLOListElement / HTMLElement in the browser, fakes in tests).
export type HighScoreListElements<Row> = {
  readonly list: { replaceChildren: (...rows: Row[]) => void }
  readonly empty: Overlay
  // Builds one row from plain text (textContent, never innerHTML: stored data is user-controlled).
  // `highlighted` marks the entry just recorded (INI-05).
  readonly createRow: (text: string, highlighted: boolean) => Row
}

// STO-02 — home Top 10: rank, initials and score; « Aucun score » only when empty (AC-09.1).
// INI-05 — the game-over results table passes the index of the new entry to highlight.
// Called at load and after a record, not every frame.
export function renderHighScores<Row>(
  elements: HighScoreListElements<Row>,
  entries: readonly Pick<HighScoreEntry, 'initials' | 'score'>[],
  highlight?: number,
): void {
  elements.list.replaceChildren(
    ...entries.map((entry, i) => elements.createRow(`${i + 1}. ${entry.initials} ${entry.score}`, i === highlight)),
  )
  elements.empty.hidden = entries.length > 0
}
