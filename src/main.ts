// Browser entry point: wires the browser layers to the game core.
const canvas = document.querySelector<HTMLCanvasElement>('#board')

if (!canvas) {
  throw new Error('Missing <canvas id="board"> in index.html')
}
