// Browser entry point: wires the browser layers to the game core.
import { startGame, type RandomGenerator } from './core'
import { initialInputState, listenToKeyboard, updateFrame, type Frame } from './input'
import { startGameLoop } from './loop'
import { CANVAS_HEIGHT, CANVAS_WIDTH, createHud, PREVIEW_SIZE, renderBoard, renderNextPiece } from './render'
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
const startButton = element<HTMLButtonElement>('#start')

startButton.addEventListener('click', () => {
  startButton.disabled = true // a second click would start a second loop
  // RNG-02 — the real random generator lives here, never in the core.
  const random: RandomGenerator = Math.random
  let current: Frame = { game: startGame(random), input: initialInputState }
  // INP-06 (partial) — game keys are live while the game is not over.
  const keyboard = listenToKeyboard(window, () => !current.game.gameOver)
  startGameLoop({
    initialState: current,
    update: (frame, elapsedMs) => (current = updateFrame(frame, keyboard.drain(), elapsedMs, random)),
    render: ({ game }) => {
      renderBoard(ctx, game)
      renderNextPiece(nextCtx, game.next) // NXT-04 — same frame as the lock
      hud(game)
    },
    requestFrame: (callback) => requestAnimationFrame(callback),
    now: () => performance.now(),
  })
})
