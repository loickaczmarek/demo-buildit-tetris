// Thin DOM layer for the initials entry (spec 09): forwards raw keys only
// while an entry is open; letter validation (INI-02) lives in src/app/.
//
// Unlike game keys (mapped by `code`, the physical key), initials use `key`,
// the typed character: an AZERTY player gets the letter printed on the key.

export type InitialsKeyEvent = Pick<KeyboardEvent, 'key' | 'repeat' | 'ctrlKey' | 'metaKey' | 'altKey' | 'preventDefault'>

// Structural subset of `window` (tests pass a fake, no jsdom).
export type InitialsKeyTarget = { addEventListener(type: 'keydown', listener: (event: InitialsKeyEvent) => void): void }

// Structurally a subset of the app's EntryCommand (input never imports app).
export type InitialsKeyCommand = 'erase' | 'skip' | { readonly letter: string }

const NAMED_KEYS: Readonly<Record<string, InitialsKeyCommand>> = { Backspace: 'erase', Escape: 'skip' } // INI-03, INI-04

// A single character is forwarded as typed (`é`, `1`… are refused by the app layer).
function commandFor(key: string): InitialsKeyCommand | undefined {
  if (Object.hasOwn(NAMED_KEYS, key)) return NAMED_KEYS[key]
  return key.length === 1 ? { letter: key } : undefined
}

// Enter is not handled here: it already arrives as 'start' via listenToStartKey.
export function listenToInitialsKeys(
  target: InitialsKeyTarget,
  isEntering: () => boolean,
  onCommand: (command: InitialsKeyCommand) => void,
): void {
  target.addEventListener('keydown', (event) => {
    if (!isEntering() || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    const command = commandFor(event.key)
    if (!command) return
    event.preventDefault() // Backspace / Escape / typed characters, only during the entry
    onCommand(command)
  })
}
