// Pure application state machine (specs/00-overview.md §5): ACCUEIL → EN JEU → GAME OVER.
// Browser-free like the core; the core stays unaware of screens and its
// `gameOver` flag remains the single source of "lost".
import { startGame, type RandomGenerator } from '../core'
import { initialInputState, updateFrame, type Frame, type InputEvent } from '../input'

// `Entrée` and the « Jouer » / « Rejouer » buttons → 'start'; « Accueil » → 'home'.
export type AppCommand = 'start' | 'home'

export type AppState = { readonly screen: 'home' } | { readonly screen: 'playing' | 'gameOver'; readonly frame: Frame }

// GAM-01 — no game exists on the home screen, so nothing can fall.
export const initialAppState: AppState = { screen: 'home' }

// GAM-02, GAM-08 — the single reset point: fresh core state and fresh input state.
export function newGame(random: RandomGenerator): AppState {
  return { screen: 'playing', frame: { game: startGame(random), input: initialInputState } }
}

// GAM-07 — a command that does not apply to the current screen returns the
// same state (a duplicate start in one frame, e.g. Enter on a focused button
// firing keydown and click, starts a single game).
// GAM-06 insertion point: `initials-entry` will block 'start' until the entry is done.
export function applyCommand(state: AppState, command: AppCommand, random: RandomGenerator): AppState {
  if (command === 'start') return state.screen === 'playing' ? state : newGame(random)
  return state.screen === 'gameOver' ? initialAppState : state
}

// One loop frame: commands first, then — only if the frame started in play —
// the input frame and gravity. INP-06: game events are discarded outside EN JEU,
// including in the frame that starts a game, so no key leaks into it.
// During play every command is a no-op, so `state` is still the current state.
export function updateApp(
  state: AppState,
  commands: readonly AppCommand[],
  events: readonly InputEvent[],
  elapsedMs: number,
  random: RandomGenerator,
): AppState {
  const commanded = commands.reduce((current, command) => applyCommand(current, command, random), state)
  if (state.screen !== 'playing') return commanded
  const frame = updateFrame(state.frame, events, elapsedMs, random)
  // GAM-03 — the screen follows the core flag, never a second source of truth.
  return { screen: frame.game.gameOver ? 'gameOver' : 'playing', frame }
}

// True only on the frame a game ends, so a score is recorded once per game
// (later game-over frames, and leaving game over, return false).
export function enteredGameOver(
  previous: AppState,
  next: AppState,
): next is Extract<AppState, { screen: 'playing' | 'gameOver' }> {
  return previous.screen === 'playing' && next.screen === 'gameOver'
}
