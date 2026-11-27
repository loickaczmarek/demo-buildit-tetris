import type { GameState } from '../core'
import { createHud, type HudElements } from './hud'

// Any element that can be shown / hidden (HTMLElement in the browser, a plain object in tests).
export type Overlay = Pick<HTMLElement, 'hidden'>

export type ScreenElements = { readonly home: Overlay; readonly gameOver: Overlay; readonly final: HudElements }

// Structural subset of AppState (src/app/), so render does not depend on app.
export type ScreenState =
  | { readonly screen: 'home' }
  | { readonly screen: 'playing' | 'gameOver'; readonly frame: { readonly game: Pick<GameState, 'score' | 'level' | 'lines'> } }

// GAM-01 home overlay, GAM-05 game-over overlay with the final score, level
// and lines (the well stays visible behind). Writes only on change, like HUD-01.
export function createScreens(elements: ScreenElements): (state: ScreenState) => void {
  const showFinal = createHud(elements.final)
  let shown: ScreenState['screen'] | undefined
  return (state) => {
    if (state.screen === 'gameOver') showFinal(state.frame.game)
    if (shown === state.screen) return
    shown = state.screen
    elements.home.hidden = state.screen !== 'home'
    elements.gameOver.hidden = state.screen !== 'gameOver'
  }
}
