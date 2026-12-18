import { contrast, darkStroke } from './darken'
import { LOGOS } from '.'

describe('logo colours on the ink paper', () => {
  it('measures contrast the WCAG way', () => {
    expect(contrast('#ECEEF4', '#0C0E13')).toBeGreaterThan(16)
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 0)
  })
  it('lifts a dark brand colour until it reads (3:1) on the dark paper', () => {
    expect(contrast(darkStroke('#1F3FBF'), '#0C0E13')).toBeGreaterThanOrEqual(3)
    expect(contrast(darkStroke('#111111'), '#0C0E13')).toBeGreaterThanOrEqual(3)
  })
  it('leaves a colour that already reads alone', () => {
    expect(darkStroke('#FFC15A')).toBe('#FFC15A')
  })
  it('keeps the hue: a blue stays a blue', () => {
    const [r, g, b] = darkStroke('#0000FF').slice(1).match(/../g)!.map((h) => parseInt(h, 16))
    expect(b).toBeGreaterThan(r); expect(b).toBeGreaterThan(g)
  })
  it('gives a six-digit hex for every colour of every logo', () => {
    for (const l of Object.values(LOGOS)) for (const c of l.colors) expect(darkStroke(c)).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
