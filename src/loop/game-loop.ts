// NFR-06, INP-08 — longest elapsed time handed to the core in one frame.
export const MAX_FRAME_DELTA_MS = 100

// Schedules a callback for the next frame (requestAnimationFrame in the browser).
export type RequestFrame = (callback: () => void) => unknown

export type GameLoopOptions<S> = {
  readonly initialState: S
  readonly update: (state: S, elapsedMs: number) => S
  readonly render: (state: S) => void
  readonly requestFrame: RequestFrame
  readonly now: () => number
}

// NFR-06 — caps a long pause (hidden tab, breakpoint) and ignores a clock
// going backwards, so the core never receives a negative delta.
export function clampFrameDelta(deltaMs: number): number {
  return Math.min(MAX_FRAME_DELTA_MS, Math.max(0, deltaMs))
}

// NFR-04, NFR-05 — rAF loop: each frame feeds the capped elapsed time to the
// core, then renders the new state in the same frame. No timer is used.
export function startGameLoop<S>({ initialState, update, render, requestFrame, now }: GameLoopOptions<S>): void {
  let state = initialState
  let last = now()
  const frame = () => {
    const time = now()
    state = update(state, clampFrameDelta(time - last))
    last = time
    render(state)
    requestFrame(frame)
  }
  render(state)
  requestFrame(frame)
}
