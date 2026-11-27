import { describe, expect, it } from 'vitest'
import { applyEntryCommand, type EntryCommand, type InitialsEntry } from './initials-entry'

const typing = (letters = ''): InitialsEntry => ({ rank: 3, letters, done: false })

const run = (entry: InitialsEntry, commands: readonly EntryCommand[]) => commands.reduce(applyEntryCommand, entry)

const letters = (...keys: string[]): EntryCommand[] => keys.map((letter) => ({ letter }))

describe('AC-09.7 — initials entry (INI-02, INI-03)', () => {
  it('a, 1, b, c, d then Enter → ABC recorded (1 refused, d ignored: the field is full)', () => {
    const typed = run(typing(), letters('a', '1', 'b', 'c', 'd'))
    expect(typed).toEqual({ rank: 3, letters: 'ABC', done: false })
    expect(applyEntryCommand(typed, 'start')).toEqual({ rank: 3, letters: 'ABC', done: true })
  })

  it('INI-02 — accepts lowercase and uppercase letters, both shown in uppercase', () => {
    expect(run(typing(), letters('a', 'B')).letters).toBe('AB')
  })

  it.each(['1', 'é', 'Shift', 'ab', ' ', '?'])('INI-02 — refuses %j (same reference)', (key) => {
    const entry = typing('A')
    expect(applyEntryCommand(entry, { letter: key })).toBe(entry)
  })

  it('INI-03 — Enter with fewer than 3 letters does nothing (same reference)', () => {
    const entry = typing('AB')
    expect(applyEntryCommand(entry, 'start')).toBe(entry)
  })

  it('INI-03 — Backspace erases the last letter; on an empty field it does nothing', () => {
    expect(applyEntryCommand(typing('AB'), 'erase').letters).toBe('A')
    const empty = typing()
    expect(applyEntryCommand(empty, 'erase')).toBe(empty)
  })
})

describe('AC-09.8 — skipped entry (INI-04)', () => {
  it('Escape records ???', () => {
    expect(applyEntryCommand(typing(), 'skip')).toEqual({ rank: 3, letters: '???', done: true })
  })

  it('Escape after partial typing still records ???', () => {
    expect(applyEntryCommand(typing('AB'), 'skip')).toEqual({ rank: 3, letters: '???', done: true })
  })
})

describe('a finished entry is frozen', () => {
  it.each<EntryCommand>([{ letter: 'a' }, 'erase', 'skip', 'start'])('ignores %j once done (same reference)', (command) => {
    const done: InitialsEntry = { rank: 1, letters: 'ABC', done: true }
    expect(applyEntryCommand(done, command)).toBe(done)
  })
})
