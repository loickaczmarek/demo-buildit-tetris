import type { GameState } from '../core'

// Any element with a text (HTMLElement in the browser, a plain object in tests).
export type HudText = { textContent: string | null }

type HudField = 'score' | 'level' | 'lines'
const HUD_FIELDS: readonly HudField[] = ['score', 'level', 'lines']

export type HudElements = Readonly<Record<HudField, HudText>>

// HUD-01 — returns a renderer that rewrites a text only when its value changed.
export function createHud(elements: HudElements): (state: Pick<GameState, HudField>) => void {
  const shown: Partial<Record<HudField, number>> = {}
  return (state) => {
    for (const field of HUD_FIELDS) {
      if (shown[field] === state[field]) continue
      shown[field] = state[field]
      elements[field].textContent = String(state[field])
    }
  }
}
