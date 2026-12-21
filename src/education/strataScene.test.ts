import { crestWidth } from './strataScene'

const logo = (w: number, h: number) => ({ name: 'x', viewBox: `0 0 ${w} ${h}`, colors: ['#000'], paths: [] })

describe('crestWidth', () => {
  it('cuts a face to its crest, so crests drawn from one edge all start on it', () => {
    expect(crestWidth(logo(286, 331), 1)).toBeCloseTo(286 / 331)
    expect(crestWidth(logo(100, 100), 2)).toBe(2)
  })
  it('holds a wordmark to twice its height', () => {
    expect(crestWidth(logo(600, 100), 1)).toBe(2)
  })
})
