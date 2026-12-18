import { stillness } from './still'

describe('stillness: a scene at rest stops drawing', () => {
  it('draws while anything moves, and for the frame it settles on, then skips', () => {
    const still = stillness()
    expect(still([0, 1])).toBe(false)
    expect(still([0.5, 1])).toBe(false) // moving
    expect(still([0.5, 1])).toBe(false) // settled: this frame still draws
    expect(still([0.5, 1])).toBe(true)
    expect(still([0.5, 1])).toBe(true)
  })
  it('wakes the moment any number moves, and when the set itself changes size', () => {
    const still = stillness()
    for (let i = 0; i < 3; i++) still([1, 2])
    expect(still([1, 2.01])).toBe(false)
    for (let i = 0; i < 3; i++) still([1, 2])
    expect(still([1, 2, 3])).toBe(false)
  })
  it('ignores drift too small to see', () => {
    const still = stillness(1e-4)
    for (let i = 0; i < 3; i++) still([1])
    expect(still([1 + 1e-6])).toBe(true)
  })
})
