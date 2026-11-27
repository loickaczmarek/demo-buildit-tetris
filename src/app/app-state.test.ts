import { describe, expect, it } from 'vitest'
import { createEmptyBoard, spawnPiece, startGame, type GameState } from '../core'
import { boardFromGrid, FIXTURE_OCCUPIED, sequenceRandom } from '../core/test-helpers'
import { initialInputState, type GameAction, type InputEvent } from '../input'
import {
  applyCommand,
  beginInitialsEntry,
  completedEntry,
  enteredGameOver,
  initialAppState,
  newGame,
  updateApp,
  type AppCommand,
  type AppState,
} from './app-state'
import type { InitialsEntry } from './initials-entry'

const neverDraws = () => {
  throw new Error('no piece may be drawn')
}

const press = (action: GameAction): InputEvent => ({ kind: 'press', action })

type InGame = Extract<AppState, { frame: unknown }>
type GameOver = Extract<AppState, { screen: 'gameOver' }>

function frameOf(state: AppState): InGame['frame'] {
  if (state.screen === 'home') throw new Error('expected a game in progress or over')
  return state.frame
}

function gameOverState(game: Partial<GameState> = {}, entry: InitialsEntry | null = null): GameOver {
  return {
    screen: 'gameOver',
    entry,
    frame: {
      game: { ...startGame(sequenceRandom('T', 'O')), board: boardFromGrid(['..........', '....#.....']), gameOver: true, ...game },
      input: initialInputState,
    },
  }
}

describe('AC-08.1 — home screen at load (GAM-01)', () => {
  it('starts on the home screen, with no game', () => {
    expect(initialAppState).toEqual({ screen: 'home' })
  })

  it('stays on home over many frames without drawing or moving any piece', () => {
    let state = initialAppState
    for (let i = 0; i < 20; i++) state = updateApp(state, [], [press('hardDrop')], 100, neverDraws)
    expect(state).toBe(initialAppState)
  })
})

describe('AC-08.2 — start (GAM-02, RNG-03)', () => {
  it('Enter on home starts a fresh game: empty board, 0 / 1 / 0, two fresh draws, fresh input', () => {
    const state = updateApp(initialAppState, ['start'], [], 16, sequenceRandom('L', 'S'))
    expect(state.screen).toBe('playing')
    const { game, input } = frameOf(state)
    expect(game.board).toEqual(createEmptyBoard())
    expect([game.score, game.lines, game.level]).toEqual([0, 0, 1])
    expect(game.active).toEqual(spawnPiece('L'))
    expect(game.next).toBe('S')
    expect(input).toEqual(initialInputState)
  })

  it('a double start in the same frame (Enter + focused button) draws only two pieces', () => {
    // sequenceRandom throws on a third draw.
    expect(updateApp(initialAppState, ['start', 'start'], [], 16, sequenceRandom('L', 'S')).screen).toBe('playing')
  })

  it('INP-06 — keys pressed on the home screen do not leak into the new game', () => {
    const state = updateApp(initialAppState, ['start'], [press('left'), press('hardDrop')], 16, sequenceRandom('L', 'S'))
    expect(frameOf(state).game.active).toEqual(spawnPiece('L'))
    expect(frameOf(state).input).toEqual(initialInputState)
  })
})

describe('GAM-03 — top out switches to the game-over screen', () => {
  it('goes to gameOver in the frame where the next piece cannot spawn', () => {
    const playing: AppState = {
      screen: 'playing',
      frame: {
        game: {
          ...startGame(sequenceRandom('O', 'T')),
          active: { type: 'O', x: 0, y: 18, rotation: 0 },
          board: boardFromGrid(['..........', '....#.....']),
        },
        input: initialInputState,
      },
    }
    const state = updateApp(playing, [], [press('hardDrop')], 16, sequenceRandom('I'))
    expect(state.screen).toBe('gameOver')
    expect(frameOf(state).game.board[1]?.[4]).toBe(FIXTURE_OCCUPIED)
  })

  it('keeps playing while the game is not lost', () => {
    const playing = newGame(sequenceRandom('T', 'O'))
    expect(updateApp(playing, [], [], 16, neverDraws).screen).toBe('playing')
  })
})

describe('AC-08.5 — game keys inactive after the end (GAM-04, INP-06)', () => {
  it('arrows and Space change nothing on the game-over screen, nor does time', () => {
    const over = gameOverState()
    const events = (['left', 'right', 'softDrop', 'rotateClockwise', 'hardDrop'] as const).map(press)
    expect(updateApp(over, [], events, 1000, neverDraws)).toBe(over)
  })
})

describe('AC-08.6 — replay (GAM-07, GAM-08)', () => {
  it('« Rejouer » from game over (score 4 200) starts a new game with nothing carried over', () => {
    const over: AppState = {
      screen: 'gameOver',
      entry: null,
      frame: {
        game: { ...gameOverState().frame.game, score: 4200, lines: 30, level: 4, gravityElapsed: 40, softDropping: true },
        input: { held: ['left', 'softDrop'], repeatElapsed: 30, repeatCharged: true },
      },
    }
    const state = updateApp(over, ['start'], [], 16, sequenceRandom('J', 'Z'))
    expect(state).toEqual(newGame(sequenceRandom('J', 'Z')))
    const { game } = frameOf(state)
    expect(game.board).toEqual(createEmptyBoard())
    expect([game.score, game.lines, game.level]).toEqual([0, 0, 1])
  })
})

describe('commands per screen (GAM-07)', () => {
  it('« Accueil » from game over returns to home', () => {
    expect(applyCommand(gameOverState(), 'home', neverDraws)).toBe(initialAppState)
  })

  it('ignores start and home during play (same reference)', () => {
    const playing = newGame(sequenceRandom('T', 'O'))
    expect(applyCommand(playing, 'start', neverDraws)).toBe(playing)
    expect(applyCommand(playing, 'home', neverDraws)).toBe(playing)
  })

  it('ignores home on the home screen', () => {
    expect(applyCommand(initialAppState, 'home', neverDraws)).toBe(initialAppState)
  })
})

describe('enteredGameOver — record a score once per game (HSC-04, STO-01)', () => {
  const playing = newGame(sequenceRandom('T', 'O'))
  const over = gameOverState()

  it('is true only on the playing → game over transition', () => {
    expect(enteredGameOver(playing, over)).toBe(true)
  })

  it.each([
    ['game over → game over (next frames)', over, over],
    ['home → playing', initialAppState, playing],
    ['game over → home', over, initialAppState],
    ['playing → playing', playing, playing],
  ])('is false for %s', (_label, previous, next) => {
    expect(enteredGameOver(previous, next)).toBe(false)
  })
})

describe('initials entry on the game-over screen (GAM-06, INI-01..06)', () => {
  const typing = (letters = ''): GameOver => gameOverState({ score: 12000 }, { rank: 3, letters, done: false })
  const recorded = (): GameOver => gameOverState({ score: 12000 }, { rank: 3, letters: 'ABC', done: true })
  const entryOf = (state: AppState) => (state.screen === 'gameOver' ? state.entry : undefined)

  it('the playing → game over transition starts with no entry', () => {
    const playing: AppState = {
      screen: 'playing',
      frame: {
        game: { ...startGame(sequenceRandom('O', 'T')), active: { type: 'O', x: 0, y: 18, rotation: 0 }, board: boardFromGrid(['..........', '....#.....']) },
        input: initialInputState,
      },
    }
    expect(entryOf(updateApp(playing, [], [press('hardDrop')], 16, sequenceRandom('I')))).toBeNull()
  })

  it('INI-01 — beginInitialsEntry opens an empty entry at the given rank, or none when the score does not qualify', () => {
    expect(beginInitialsEntry(gameOverState(), 3).entry).toEqual({ rank: 3, letters: '', done: false })
    expect(beginInitialsEntry(gameOverState(), null).entry).toBeNull()
  })

  it('AC-09.7 — letters typed through updateApp fill the entry (INI-02)', () => {
    const commands: AppCommand[] = [{ letter: 'a' }, { letter: '1' }, { letter: 'b' }, { letter: 'c' }, { letter: 'd' }]
    expect(entryOf(updateApp(typing(), commands, [], 16, neverDraws))).toEqual({ rank: 3, letters: 'ABC', done: false })
  })

  it('INI-03 / GAM-06 — Enter while typing never starts a game; with 3 letters it records', () => {
    expect(updateApp(typing('AB'), ['start'], [], 16, neverDraws)).toEqual(typing('AB'))
    expect(entryOf(updateApp(typing('ABC'), ['start'], [], 16, neverDraws))).toEqual({ rank: 3, letters: 'ABC', done: true })
  })

  it('GAM-07 — « Accueil » is ignored while typing (same reference)', () => {
    const state = typing('A')
    expect(applyCommand(state, 'home', neverDraws)).toBe(state)
  })

  it('INI-06 / AC-08.5 — game keys change nothing while typing', () => {
    const state = typing('A')
    const events = (['left', 'rotateClockwise', 'rotateCounterClockwise', 'hardDrop'] as const).map(press)
    expect(updateApp(state, [], events, 1000, neverDraws)).toBe(state)
  })

  it('GAM-07 — once recorded, Enter replays and « Accueil » goes home', () => {
    expect(updateApp(recorded(), ['start'], [], 16, sequenceRandom('J', 'Z'))).toEqual(newGame(sequenceRandom('J', 'Z')))
    expect(applyCommand(recorded(), 'home', neverDraws)).toBe(initialAppState)
  })

  it('AC-08.6 — without qualification, Enter still replays immediately', () => {
    expect(updateApp(gameOverState(), ['start'], [], 16, sequenceRandom('J', 'Z'))).toEqual(newGame(sequenceRandom('J', 'Z')))
  })

  it.each<AppCommand>([{ letter: 'a' }, 'erase', 'skip'])('entry commands %j do nothing outside an open entry (same reference)', (command) => {
    const playing = newGame(sequenceRandom('T', 'O'))
    for (const state of [initialAppState, playing, gameOverState(), recorded()]) {
      expect(applyCommand(state, command, neverDraws)).toBe(state)
    }
  })

  it('D5 — commands after the one completing the entry are discarded in the same frame', () => {
    const state = updateApp(typing(), [{ letter: 'a' }, { letter: 'b' }, { letter: 'c' }, 'start', 'start'], [], 16, neverDraws)
    expect(entryOf(state)).toEqual({ rank: 3, letters: 'ABC', done: true })
    const skipped = updateApp(typing(), ['skip', 'home'], [], 16, neverDraws)
    expect(entryOf(skipped)).toEqual({ rank: 3, letters: '???', done: true })
  })

  describe('completedEntry — record once, when the entry is validated or skipped', () => {
    it('returns the finished entry on the frame it completes', () => {
      expect(completedEntry(typing('ABC'), recorded())).toEqual({ rank: 3, letters: 'ABC', done: true })
    })

    it.each([
      ['typing → typing', typing('A'), typing('AB')],
      ['recorded → recorded (next frames)', recorded(), recorded()],
      ['recorded → playing', recorded(), newGame(sequenceRandom('T', 'O'))],
      ['playing → game over', newGame(sequenceRandom('T', 'O')), typing()],
      ['no entry → no entry', gameOverState(), gameOverState()],
    ])('is null for %s', (_label, previous, next) => {
      expect(completedEntry(previous, next)).toBeNull()
    })
  })
})
