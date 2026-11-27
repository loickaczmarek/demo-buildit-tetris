// Spec 09 initials entry (INI-02..04): pure, so the whole typing sequence is
// unit-testable. The DOM layer forwards raw keys; validation happens here.

// `done: false` = typing; `done: true` = recorded, results table shown (INI-05).
export type InitialsEntry = { readonly rank: number; readonly letters: string; readonly done: boolean }

// 'start' = Entrée (validate), 'erase' = Retour arrière, 'skip' = Échap, `letter` = a typed key.
export type EntryCommand = 'start' | 'erase' | 'skip' | { readonly letter: string }

const INITIALS_LENGTH = 3
const LETTER = /^[a-z]$/i // INI-02 — A–Z only

// A command that changes nothing returns the same reference; a finished entry is frozen.
export function applyEntryCommand(entry: InitialsEntry, command: EntryCommand): InitialsEntry {
  if (entry.done) return entry
  switch (command) {
    case 'start': // INI-03 — validates only a full field
      return entry.letters.length === INITIALS_LENGTH ? { ...entry, done: true } : entry
    case 'erase': // INI-03
      return entry.letters ? { ...entry, letters: entry.letters.slice(0, -1) } : entry
    case 'skip': // INI-04
      return { ...entry, letters: '???', done: true }
    default: // INI-02 — uppercase; a 4th letter is ignored
      return LETTER.test(command.letter) && entry.letters.length < INITIALS_LENGTH
        ? { ...entry, letters: entry.letters + command.letter.toUpperCase() }
        : entry
  }
}
