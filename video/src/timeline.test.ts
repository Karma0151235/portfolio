import { describe, expect, it } from 'vitest'
import { cursorAt, easeInOut, pathBetween, sceneStarts, totalFrames } from './timeline'

const three = [{ id: 'a', frames: 30 }, { id: 'b', frames: 60 }, { id: 'c', frames: 10 }]

describe('the film timeline', () => {
  it('starts each scene where the last ended, less the crossfade', () => {
    expect(sceneStarts(three)).toEqual([0, 30, 90])
    expect(sceneStarts(three, 10)).toEqual([0, 20, 70])
  })
  it('runs as long as its scenes, overlapped at each crossfade', () => {
    expect(totalFrames(three, 10)).toBe(80)
    expect(totalFrames(three, 0)).toBe(100)
  })
})

describe('the cursor', () => {
  const track = [{ f: 0, x: 0, y: 0 }, { f: 10, x: 100, y: 50, down: true }]
  it('moves in a line between recorded points', () => {
    expect(cursorAt(track, 5)).toMatchObject({ x: 50, y: 25 })
  })
  it('is held down on the frames it was pressed', () => {
    expect(cursorAt(track, 10)?.down).toBe(true)
    expect(cursorAt(track, 5)?.down).toBeFalsy()
  })
  it('is not drawn before it appears or after it goes', () => {
    expect(cursorAt(track, -1)).toBeNull()
    expect(cursorAt(track, 11)).toBeNull()
    expect(cursorAt([], 0)).toBeNull()
  })
})

describe('easing', () => {
  it('starts at 0, ends at 1 and passes the middle at half way', () => {
    expect(easeInOut(0)).toBe(0); expect(easeInOut(1)).toBe(1); expect(easeInOut(0.5)).toBeCloseTo(0.5)
  })
  it('makes an eased path of the given length, end to end', () => {
    const p = pathBetween([0, 0], [100, 0], 5)
    expect(p).toHaveLength(5)
    expect(p[0]).toEqual([0, 0]); expect(p[4]).toEqual([100, 0])
    for (let i = 1; i < 5; i++) expect(p[i][0]).toBeGreaterThan(p[i - 1][0])
  })
})
