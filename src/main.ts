// Browser entry point: wires the browser layers to the app state machine.
// One rAF loop and one set of listeners for the whole page lifetime:
// starting or restarting a game only replaces the loop state (no duplicate
// loop, no duplicate listener).
import {
  beginInitialsEntry,
  completedEntry,
  enteredGameOver,
  initialAppState,
  updateApp,
  type AppCommand,
  type AppState,
} from './app'
import { rankFor, type RandomGenerator } from './core'
import { listenToInitialsKeys, listenToKeyboard, listenToStartKey } from './input'
import { startGameLoop } from './loop'
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  createHud,
  createInitialsView,
  createScreens,
  PREVIEW_SIZE,
  renderBoard,
  renderHighScores,
  renderNextPiece,
} from './render'
import { browserStorage, createHighScoreStore } from './storage'
import './style.css'

function element<T extends HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector)
  if (!found) throw new Error(`Missing ${selector} in index.html`)
  return found
}

function context2d(selector: string, width: number, height: number): CanvasRenderingContext2D {
  const canvas = element<HTMLCanvasElement>(selector)
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')
  return ctx
}

const ctx = context2d('#board', CANVAS_WIDTH, CANVAS_HEIGHT)
const nextCtx = context2d('#next', PREVIEW_SIZE, PREVIEW_SIZE)

const hud = createHud({ score: element('#score'), level: element('#level'), lines: element('#lines') })
const screens = createScreens({
  home: element('#home'),
  gameOver: element('#game-over'),
  final: { score: element('#final-score'), level: element('#final-level'), lines: element('#final-lines') },
})

const initialsView = createInitialsView({
  slot: element('#initials-slot'),
  rank: element('#initials-rank'),
  letters: element('#initials-letters'),
  scores: element('#game-over-scores'),
  actions: element('#game-over-actions'),
})

const createRow = (text: string, highlighted: boolean) => {
  const row = Object.assign(document.createElement('li'), { textContent: text })
  if (highlighted) {
    row.classList.add('highlight')
    row.setAttribute('aria-current', 'true')
  }
  return row
}
const highScores = createHighScoreStore(browserStorage())
const highScoreList = { list: element('#high-scores'), empty: element('#high-scores-empty'), createRow }
// Only rendered right after a record, so never empty: no « Aucun score » element.
const gameOverScoreList = { list: element('#game-over-scores'), empty: { hidden: true }, createRow }
renderHighScores(highScoreList, highScores.entries()) // STO-02

// RNG-02 — the real random generator lives here, never in the core.
const random: RandomGenerator = Math.random
let app: AppState = initialAppState
// Screen commands are queued and drained by the loop, like key events (INP-02).
let commands: AppCommand[] = []
const push = (command: AppCommand) => void commands.push(command)
const queue = (command: AppCommand) => () => push(command)

// INP-04 — game keys block their default only in EN JEU.
const keyboard = listenToKeyboard(window, () => app.screen === 'playing')
listenToStartKey(window, queue('start'))
// INI-06 — while the initials are typed, keys go to the entry (game keys are discarded by updateApp).
listenToInitialsKeys(window, () => app.screen === 'gameOver' && app.entry?.done === false, push)
element('#play').addEventListener('click', queue('start'))
element('#replay').addEventListener('click', queue('start'))
element('#to-home').addEventListener('click', queue('home'))

startGameLoop({
  initialState: app,
  update: (state, elapsedMs) => {
    const queued = commands
    commands = []
    // Key events are drained on every screen, so nothing piles up outside EN JEU.
    let next = updateApp(state, queued, keyboard.drain(), elapsedMs, random)
    // GAM-06, INI-01 — a qualifying score opens the initials entry at its rank.
    if (enteredGameOver(state, next)) next = beginInitialsEntry(next, rankFor(highScores.entries(), next.frame.game.score))
    // INI-03..05 — record once, when the entry is validated or skipped, then show the results.
    const done = completedEntry(state, next)
    if (done && next.screen === 'gameOver') {
      const { score, level, lines } = next.frame.game
      highScores.record({ initials: done.letters, score, level, lines, date: new Date().toISOString() })
      renderHighScores(highScoreList, highScores.entries())
      renderHighScores(gameOverScoreList, highScores.entries(), done.rank - 1)
    }
    return (app = next)
  },
  render: (state) => {
    const game = state.screen === 'home' ? null : state.frame.game
    renderBoard(ctx, game)
    renderNextPiece(nextCtx, game?.next ?? null) // NXT-04 — same frame as the lock
    if (game) hud(game)
    screens(state)
    if (state.screen === 'gameOver') initialsView(state.entry)
  },
  requestFrame: (callback) => requestAnimationFrame(callback),
  now: () => performance.now(),
})
