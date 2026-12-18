import { contrast, darkLogo, darkStroke, INK_PAPER, lensColor, lightStroke, LIGHT_FACE } from './darken'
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

describe('lightStroke: a pale brand colour deepened for the light card', () => {
  it('a colour that already reads comes back unchanged', () => {
    expect(lightStroke('#1F3FBF')).toBe('#1F3FBF')
  })
  it('a pale one is deepened, keeping its hue, until it reads at 4.5:1 on the card', () => {
    const c = lightStroke('#FFB900')
    expect(contrast(c, LIGHT_FACE)).toBeGreaterThanOrEqual(4.5)
    expect(c).not.toBe('#FFB900')
  })
})

describe('darkLogo: a logo colour for the dark paper, as the ink recolours it, and bright', () => {
  it('is the ink\'s own recolouring where that already reads well, so nothing shifts as the ink hands over', () => {
    expect(darkLogo('#0C243C')).toBe(lensColor('#0C243C'))
    expect(contrast(darkLogo('#0C243C'), INK_PAPER)).toBeGreaterThan(12) // near-black marks come out near-white
  })
  it('lifts any colour to at least 7:1 on the paper', () => {
    for (const c of ['#D7192D', '#F2A400', '#A259FF', '#FFB900', '#8E3F86', '#6F7682', '#1E5BE6']) expect(contrast(darkLogo(c), INK_PAPER)).toBeGreaterThanOrEqual(7)
  })
  it('keeps a brand red red', () => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(darkLogo('#C7000B').slice(i, i + 2), 16))
    expect(r).toBeGreaterThan(g + 60); expect(r).toBeGreaterThan(b + 60)
  })
})
