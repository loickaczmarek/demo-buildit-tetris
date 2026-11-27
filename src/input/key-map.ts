// Key table (specs/03-input-handling.md) — physical keys (KeyboardEvent.code),
// so QWERTY and AZERTY share the layout: KeyW is the AZERTY Z key.
export type GameAction = 'left' | 'right' | 'softDrop' | 'rotateClockwise' | 'rotateCounterClockwise' | 'hardDrop'

const KEY_BINDINGS: Readonly<Record<string, GameAction>> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowDown: 'softDrop',
  ArrowUp: 'rotateClockwise',
  KeyX: 'rotateClockwise',
  KeyZ: 'rotateCounterClockwise',
  KeyW: 'rotateCounterClockwise',
  Space: 'hardDrop',
}

// INP-05 — any other key is ignored. Object.hasOwn: 'toString' & co. are not keys.
export function actionForCode(code: string): GameAction | null {
  return Object.hasOwn(KEY_BINDINGS, code) ? (KEY_BINDINGS[code] ?? null) : null
}
