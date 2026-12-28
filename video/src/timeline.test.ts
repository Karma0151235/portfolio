import { describe, expect, it } from 'vitest'
import { BEAT, END_AT, FPS, SHOTS, VIEW } from './edit'
import { cameraAt, countAt, cursorAt, easeInOut, framing, pathBetween, shotStarts, totalFrames } from './timeline'

describe('the edit', () => {
  const starts = shotStarts(SHOTS, BEAT)
  it('lays shots end to end', () => {
    expect(shotStarts([{ beats: 8 }, { beats: 4 }, { beats: 2 }], 30)).toEqual([0, 240, 360])
  })
  it('runs just under the minute the site promises', () => {
    const s = totalFrames(SHOTS, BEAT) / FPS
    expect(s).toBeGreaterThan(50); expect(s).toBeLessThanOrEqual(60)
  })
  it('opens the run of projects where the music opens up, at 38 seconds', () => {
    expect(starts[SHOTS.findIndex((s) => s.id === 'aegis')] / FPS).toBe(38)
  })
  it('keeps the opening sentence to one story, so no result is lent to another', () => {
    const opening = SHOTS.slice(0, 3)
    expect(new Set(opening.map((s) => s.figure?.path)).size).toBe(1)
    expect(opening.map((s) => s.figure?.step)).toEqual([0, 1, 2])
  })
  it('has each shot named once, with its camera moves in order and inside the shot', () => {
    expect(new Set(SHOTS.map((s) => s.id)).size).toBe(SHOTS.length)
    for (const s of SHOTS) (s.camera ?? []).forEach((k, i, all) => {
      expect(k.f).toBeLessThanOrEqual(s.beats * BEAT)
      if (i) expect(k.f).toBeGreaterThan(all[i - 1].f)
    })
  })
  it('leaves the end card up long enough to read', () => {
    expect(SHOTS[SHOTS.length - 1].beats * BEAT - END_AT).toBeGreaterThanOrEqual(4 * FPS)
  })
})

describe('the camera', () => {
  const keys = [{ f: 0, x: 100, y: 100, z: 1 }, { f: 10, x: 300, y: 200, z: 4 }]
  it('rests on its first and last keys', () => {
    expect(cameraAt(keys, -5)).toMatchObject({ x: 100, z: 1 }); expect(cameraAt(keys, 99)).toMatchObject({ x: 300, z: 4 })
  })
  it('is half way, by ratio, at half time', () => {
    const c = cameraAt(keys, 5)
    expect(c.x).toBeCloseTo(200); expect(c.z).toBeCloseTo(2)
  })
  it('never shows past the edge of the page', () => {
    expect(framing({ x: 0, y: 0, z: 2 }, 1280, 720)).toEqual({ left: 0, top: 0 })
    expect(framing({ x: 1280, y: 720, z: 2 }, 1280, 720)).toEqual({ left: -1280, top: -720 })
    for (const s of SHOTS) for (const k of s.camera ?? []) {
      const { left, top } = framing(k, VIEW.w, VIEW.h)
      expect(left).toBeLessThanOrEqual(0); expect(left + VIEW.w * k.z).toBeGreaterThanOrEqual(VIEW.w - 1e-6)
      expect(top).toBeLessThanOrEqual(0); expect(top + VIEW.h * k.z).toBeGreaterThanOrEqual(VIEW.h - 1e-6)
    }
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

describe('counting and easing', () => {
  it('counts up to exactly the number, and stays there', () => {
    expect(countAt(95, 0, 40)).toBe(0); expect(countAt(95, 40, 40)).toBe(95); expect(countAt(95, 400, 40)).toBe(95)
    for (let f = 1; f <= 40; f++) expect(countAt(95, f, 40)).toBeGreaterThanOrEqual(countAt(95, f - 1, 40))
  })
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
