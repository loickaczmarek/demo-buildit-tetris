import { describe, expect, it } from 'vitest'
import { listenToInitialsKeys, type InitialsKeyEvent, type InitialsKeyTarget } from './initials-keys'

type Command = Parameters<Parameters<typeof listenToInitialsKeys>[2]>[0]

function setup(entering = true) {
  let listener: ((event: InitialsKeyEvent) => void) | undefined
  const target: InitialsKeyTarget = { addEventListener: (_type, l) => void (listener = l) }
  const commands: Command[] = []
  listenToInitialsKeys(target, () => entering, (command) => void commands.push(command))
  const press = (key: string, extra: Partial<InitialsKeyEvent> = {}) => {
    let prevented = 0
    listener?.({ key, repeat: false, ctrlKey: false, metaKey: false, altKey: false, preventDefault: () => void prevented++, ...extra })
    return prevented
  }
  return { press, commands }
}

describe('initials keyboard (INI-02..04, INI-06)', () => {
  it('INI-02 — a typed character becomes a letter command (validated by the app layer) and blocks its default', () => {
    const { press, commands } = setup()
    expect(press('a')).toBe(1)
    expect(press('1')).toBe(1)
    expect(commands).toEqual([{ letter: 'a' }, { letter: '1' }])
  })

  it('INI-03 / INI-04 — Backspace erases, Escape skips', () => {
    const { press, commands } = setup()
    expect(press('Backspace')).toBe(1)
    expect(press('Escape')).toBe(1)
    expect(commands).toEqual(['erase', 'skip'])
  })

  it('Enter is left to the start key listener (one source per key)', () => {
    const { press, commands } = setup()
    expect(press('Enter')).toBe(0)
    expect(commands).toEqual([])
  })

  it.each<[string, Partial<InitialsKeyEvent>]>([
    ['OS repeat', { repeat: true }],
    ['Ctrl', { ctrlKey: true }],
    ['Meta', { metaKey: true }],
    ['Alt', { altKey: true }],
  ])('ignores keys with %s (browser shortcuts stay intact)', (_label, extra) => {
    const { press, commands } = setup()
    expect(press('r', extra)).toBe(0)
    expect(commands).toEqual([])
  })

  it('ignores multi-character keys other than Backspace / Escape (Shift, ArrowLeft…)', () => {
    const { press, commands } = setup()
    expect(press('Shift')).toBe(0)
    expect(press('ArrowLeft')).toBe(0)
    expect(commands).toEqual([])
  })

  it('does nothing — not even preventDefault — when no entry is open', () => {
    const { press, commands } = setup(false)
    expect(press('a') + press('Backspace') + press('Escape')).toBe(0)
    expect(commands).toEqual([])
  })
})
