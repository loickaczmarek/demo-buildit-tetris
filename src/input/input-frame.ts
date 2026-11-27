// Pure input logic: queued key events + injected elapsed time -> new frame.
// No DOM and no real clock here (DAS-03): the loop feeds the capped delta.
import {
  hardDrop,
  moveLeft,
  moveRight,
  rotateClockwise,
  rotateCounterClockwise,
  startSoftDrop,
  stopSoftDrop,
  tick,
  type GameState,
  type RandomGenerator,
} from '../core'
import type { GameAction } from './key-map'

// Spec "Paramètres" — lateral repeat delays.
export const DAS_MS = 170
export const ARR_MS = 50

export type InputEvent = { readonly kind: 'press' | 'release'; readonly action: GameAction } | { readonly kind: 'releaseAll' }

// Key state kept apart from GameState: the core stays free of input concerns.
export type InputState = {
  // INP-01 — held actions in press order (DAS-04: the last direction wins).
  readonly held: readonly GameAction[]
  // ms accumulated by the active direction since its last move.
  readonly repeatElapsed: number
  // false during the DAS phase, true once the DAS has fired (ARR phase).
  readonly repeatCharged: boolean
}

export type Frame = { readonly game: GameState; readonly input: InputState }

export const initialInputState: InputState = { held: [], repeatElapsed: 0, repeatCharged: false }

type Direction = 'left' | 'right'
type Command = GameAction | 'stopSoftDrop'

const COMMANDS: Readonly<Record<Command, (game: GameState, random: RandomGenerator) => GameState>> = {
  left: moveLeft,
  right: moveRight,
  rotateClockwise,
  rotateCounterClockwise,
  hardDrop,
  softDrop: startSoftDrop,
  stopSoftDrop,
}

// INP-06 — the core does not block moves and rotations once the game is over.
// This guards the top-out frame (events queued after the lock that ends the
// game); `updateApp` (src/app/) discards game events on the other screens.
function perform(game: GameState, command: Command, random: RandomGenerator): GameState {
  return game.gameOver ? game : COMMANDS[command](game, random)
}

function isDirection(action: GameAction): action is Direction {
  return action === 'left' || action === 'right'
}

// DAS-04 — the last held direction is the active one.
function activeDirection(held: readonly GameAction[]): Direction | undefined {
  return held.filter(isDirection).at(-1)
}

// Returns the same array when the event changes nothing (duplicate press,
// release of a key that is not held).
function heldAfter(held: readonly GameAction[], event: InputEvent): readonly GameAction[] {
  switch (event.kind) {
    case 'press':
      return held.includes(event.action) ? held : [...held, event.action]
    case 'release':
      return held.includes(event.action) ? held.filter((action) => action !== event.action) : held
    case 'releaseAll': // INP-07
      return held.length === 0 ? held : []
  }
}

// The event's own one-shot effect (INP-03: rotations and hard drop never repeat;
// SFT-02 / SFT-05 soft drop start/stop). Lateral moves come from the cycle.
function eventCommand(event: InputEvent): Command | null {
  if (event.kind === 'press') return isDirection(event.action) ? null : event.action
  return event.kind === 'releaseAll' || event.action === 'softDrop' ? 'stopSoftDrop' : null
}

function applyEvent(frame: Frame, event: InputEvent, random: RandomGenerator): Frame {
  const held = heldAfter(frame.input.held, event)
  if (held === frame.input.held) return frame
  const command = eventCommand(event)
  const game = command ? perform(frame.game, command, random) : frame.game
  const direction = activeDirection(held)
  if (direction === activeDirection(frame.input.held)) return { game, input: { ...frame.input, held } }
  // DAS-01, DAS-04 — a new active direction starts a cycle: immediate move, then DAS.
  return {
    game: direction ? perform(game, direction, random) : game,
    input: { held, repeatElapsed: 0, repeatCharged: false },
  }
}

// DAS-02, DAS-03 — time-based repeat, as many moves as intervals elapsed.
// DAS-05 — a refused move still consumes its interval and keeps the repeat.
// DAS-06 — the repeat state does not depend on the piece, so it survives a spawn.
function advanceRepeat(frame: Frame, elapsedMs: number, random: RandomGenerator): Frame {
  const direction = activeDirection(frame.input.held)
  if (!direction) return frame
  let { game } = frame
  let elapsed = frame.input.repeatElapsed + elapsedMs
  let charged = frame.input.repeatCharged
  while (elapsed >= (charged ? ARR_MS : DAS_MS)) {
    elapsed -= charged ? ARR_MS : DAS_MS
    charged = true
    game = perform(game, direction, random)
  }
  return { game, input: { ...frame.input, repeatElapsed: elapsed, repeatCharged: charged } }
}

// INP-02 — queued events in arrival order, then the lateral repeat. The frame
// applying a press counts towards its DAS (safe: DAS 170 ms > 100 ms frame cap).
export function applyInputFrame(
  frame: Frame,
  events: readonly InputEvent[],
  elapsedMs: number,
  random: RandomGenerator,
): Frame {
  const afterEvents = events.reduce((current, event) => applyEvent(current, event, random), frame)
  return advanceRepeat(afterEvents, elapsedMs, random)
}

// INP-02 — the single place ordering inputs before gravity.
export function updateFrame(frame: Frame, events: readonly InputEvent[], elapsedMs: number, random: RandomGenerator): Frame {
  const { game, input } = applyInputFrame(frame, events, elapsedMs, random)
  return { game: tick(game, elapsedMs, random), input }
}
