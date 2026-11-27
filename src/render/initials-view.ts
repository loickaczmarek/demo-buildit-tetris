// Spec 09 initials entry display on the GAME OVER overlay (INI-01, INI-05, GAM-06).
import type { HudText } from './hud'
import type { Overlay } from './screens'

// Structural subset of InitialsEntry (src/app/), so render does not depend on app.
export type InitialsEntryView = { readonly rank: number; readonly letters: string; readonly done: boolean }

export type InitialsViewElements = {
  readonly slot: Overlay // rank prompt + letters, shown while typing
  readonly rank: HudText
  readonly letters: HudText
  readonly scores: Overlay // results table, shown once recorded (INI-05)
  readonly actions: Overlay // Rejouer / Accueil, hidden while typing (GAM-06)
}

// INI-01 — French ordinal, as in « 3ᵉ ».
export function formatRank(rank: number): string {
  return rank === 1 ? '1ᵉʳ' : `${rank}ᵉ`
}

export function formatLetters(letters: string): string {
  return [...letters.padEnd(3, '_')].join(' ')
}

// Called every frame on game over; writes only on change, like HUD-01.
export function createInitialsView(elements: InitialsViewElements): (entry: InitialsEntryView | null) => void {
  const shown: { phase?: 'none' | 'typing' | 'done'; rank?: string; letters?: string } = {}
  const write = (key: 'rank' | 'letters', text: string) => {
    if (shown[key] === text) return
    shown[key] = text
    elements[key].textContent = text
  }
  return (entry) => {
    const phase = entry === null ? 'none' : entry.done ? 'done' : 'typing'
    if (entry && phase === 'typing') {
      write('rank', `Nouveau record : ${formatRank(entry.rank)} !`)
      write('letters', formatLetters(entry.letters))
    }
    if (shown.phase === phase) return
    shown.phase = phase
    elements.slot.hidden = phase !== 'typing'
    elements.scores.hidden = phase !== 'done'
    elements.actions.hidden = phase === 'typing'
  }
}
