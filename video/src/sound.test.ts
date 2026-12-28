import { describe, expect, it } from 'vitest'
import { BEAT, SHOTS } from './edit'
import { soundtrack } from './sound'
import { shotStarts, totalFrames } from './timeline'

const filmed = { ask: { marks: [{ f: 45, kind: 'click' as const }, { f: 80, kind: 'key' as const }, { f: 84, kind: 'key' as const }] }, night: { marks: [{ f: 46, kind: 'strike' as const }] } }
const at = (id: string) => shotStarts(SHOTS, BEAT)[SHOTS.findIndex((s) => s.id === id)]

describe('the soundtrack', () => {
  const cues = soundtrack(filmed)
  it('sounds a press and the meeting balls on the very frame they are seen', () => {
    expect(cues.filter((c) => c.file === 'click').map((c) => c.at)).toEqual([at('ask') + 45])
    expect(cues.filter((c) => c.file === 'strike').map((c) => c.at)).toEqual([at('night') + 46])
  })
  it('never plays the same key twice running', () => {
    const keys = cues.filter((c) => c.file.startsWith('key'))
    expect(keys).toHaveLength(2); expect(keys[0].file).not.toBe(keys[1].file)
  })
  it('keeps every sound inside the film and no louder than it was made', () => {
    for (const c of cues) { expect(c.at).toBeGreaterThanOrEqual(0); expect(c.at).toBeLessThan(totalFrames(SHOTS, BEAT)); expect(c.volume).toBeLessThanOrEqual(1) }
  })
})
