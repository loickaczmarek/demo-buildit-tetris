// Pure application state machine (specs/00-overview.md §5): ACCUEIL → EN JEU → GAME OVER.
// Browser-free like the core; the core stays unaware of screens and its
// `gameOver` flag remains the single source of "lost".
import { startGame, type RandomGenerator } from '../core'
import { initialInputState, updateFrame, type Frame, type InputEvent } from '../input'
import { applyEntryCommand, type EntryCommand, type InitialsEntry } from './initials-entry'

// `Entrée` and the « Jouer » / « Rejouer » buttons → 'start'; « Accueil » → 'home';
// Retour arrière / Échap / typed keys → 'erase' / 'skip' / `letter` (initials entry).
export type AppCommand = 'home' | EntryCommand

// Game over carries the initials entry (GAM-06): `null` = the score does not
// qualify (buttons right away); otherwise typing, then recorded (INI-05).
export type AppState =
  | { readonly screen: 'home' }
  | { readonly screen: 'playing'; readonly frame: Frame }
  | { readonly screen: 'gameOver'; readonly frame: Frame; readonly entry: InitialsEntry | null }

type GameOverState = Extract<AppState, { screen: 'gameOver' }>

// GAM-01 — no game exists on the home screen, so nothing can fall.
export const initialAppState: AppState = { screen: 'home' }

// GAM-02, GAM-08 — the single reset point: fresh core state and fresh input state.
export function newGame(random: RandomGenerator): AppState {
  return { screen: 'playing', frame: { game: startGame(random), input: initialInputState } }
}

// INI-01 — `rank` comes from the high-score table (rankFor), `null` when the score does not qualify.
export function beginInitialsEntry(state: GameOverState, rank: number | null): GameOverState {
  return { ...state, entry: rank === null ? null : { rank, letters: '', done: false } }
}

const isTyping = (state: AppState): state is GameOverState & { entry: InitialsEntry } =>
  state.screen === 'gameOver' && state.entry?.done === false

// GAM-07 — a command that does not apply to the current screen returns the
// same state (a duplicate start in one frame, e.g. Enter on a focused button
// firing keydown and click, starts a single game).
// GAM-06, INI-06 — while the initials are typed, every command goes to the
// entry: Enter validates instead of replaying, « Accueil » is not offered yet.
export function applyCommand(state: AppState, command: AppCommand, random: RandomGenerator): AppState {
  if (isTyping(state)) {
    if (command === 'home') return state
    const entry = applyEntryCommand(state.entry, command)
    return entry === state.entry ? state : { ...state, entry }
  }
  if (command === 'start') return state.screen === 'playing' ? state : newGame(random)
  if (command === 'home') return state.screen === 'gameOver' ? initialAppState : state
  return state // entry commands outside an open entry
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
  let commanded = state
  for (const command of commands) {
    const next = applyCommand(commanded, command, random)
    // The frame's remaining commands are discarded once an entry completes,
    // so completedEntry sees it (a second Enter cannot replay before the record).
    if (completedEntry(commanded, next)) return next
    commanded = next
  }
  if (state.screen !== 'playing') return commanded
  const frame = updateFrame(state.frame, events, elapsedMs, random)
  // GAM-03 — the screen follows the core flag, never a second source of truth.
  return frame.game.gameOver ? { screen: 'gameOver', frame, entry: null } : { screen: 'playing', frame }
}

// True only on the frame a game ends, so the entry opens once per game
// (later game-over frames, and leaving game over, return false).
export function enteredGameOver(previous: AppState, next: AppState): next is GameOverState {
  return previous.screen === 'playing' && next.screen === 'gameOver'
}

// INI-03, INI-04 — the finished entry on the frame it is validated or skipped
// (record once), `null` otherwise.
export function completedEntry(previous: AppState, next: AppState): InitialsEntry | null {
  return isTyping(previous) && next.screen === 'gameOver' && next.entry?.done ? next.entry : null
}
