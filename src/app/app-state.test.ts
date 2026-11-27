import { describe, expect, it } from 'vitest'
import { createEmptyBoard, spawnPiece, startGame, type GameState } from '../core'
import { boardFromGrid, FIXTURE_OCCUPIED, sequenceRandom } from '../core/test-helpers'
import { initialInputState, type GameAction, type InputEvent } from '../input'
import { applyCommand, enteredGameOver, initialAppState, newGame, updateApp, type AppState } from './app-state'

const neverDraws = () => {
  throw new Error('no piece may be drawn')
}

const press = (action: GameAction): InputEvent => ({ kind: 'press', action })

type InGame = Extract<AppState, { frame: unknown }>

function frameOf(state: AppState): InGame['frame'] {
  if (state.screen === 'home') throw new Error('expected a game in progress or over')
  return state.frame
}

function gameOverState(game: Partial<GameState> = {}): InGame {
  return {
    screen: 'gameOver',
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
