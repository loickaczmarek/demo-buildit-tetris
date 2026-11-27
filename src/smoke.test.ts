import { describe, expect, it } from 'vitest'

// AT-1 (project-scaffold): proves the toolchain runs TypeScript tests.
describe('toolchain smoke test', () => {
  it('runs a TypeScript test with Vitest', () => {
    const sum: number = 1 + 1
    expect(sum).toBe(2)
  })
})
