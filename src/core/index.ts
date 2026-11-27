// Pure game core: state + action -> new state.
// Contract: no browser API, no real clock, no global randomness, no storage,
// and no import from the browser layers (input, loop, render, storage).
// Time and randomness are injected by callers. Enforced by
// architecture.test.ts and by tsconfig.core.json (no DOM lib).
export * from './board'
export * from './game'
export * from './gravity'
export * from './line-clear'
export * from './lock'
export * from './movement'
export * from './pieces'
export * from './random'
export * from './score'
export * from './high-scores'
