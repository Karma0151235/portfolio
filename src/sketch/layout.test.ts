import { bandLayout } from './Figure'
import { frameDrawing } from './SketchStage'

const chip = (side: 'left' | 'right', w = 160, h = 40) => ({ side, w, h })

describe('label bands', () => {
  it('keeps a top chip clear of the step counter, and a bottom chip clear of the caption', () => {
    const { at } = bandLayout(600, 500, ['top', 'bottom'], [chip('left'), chip('right')])
    expect(at[0].y).toBeGreaterThanOrEqual(44)
    expect(at[1].y + 40).toBeLessThanOrEqual(500 - 34)
    expect(at[0].x).toBe(14)
    expect(at[1].x).toBe(600 - 14 - 160)
  })

  it('stacks two chips on one side instead of overlapping them', () => {
    const { at } = bandLayout(600, 500, ['top', 'top'], [chip('left'), chip('left')])
    expect(at[1].y).toBeGreaterThanOrEqual(at[0].y + 40)
  })

  it('stacks a left and a right chip that would touch across a narrow figure', () => {
    const { at } = bandLayout(330, 500, ['top', 'top'], [chip('left'), chip('right')])
    expect(at[1].y).toBeGreaterThanOrEqual(at[0].y + 40)
  })

  it('tells the drawing how much room the bands take', () => {
    const { insets } = bandLayout(600, 500, ['top', 'bottom'], [chip('left'), chip('right')])
    expect(insets.t).toBeGreaterThan(44 + 40)
    expect(insets.b).toBeGreaterThan(34 + 40)
  })
})

describe('framing a drawing', () => {
  it('fits the drawing inside the room left by its labels', () => {
    const w = 600, h = 500, ins = { t: 120, r: 20, b: 100, l: 20 }, ext = { x0: -5, x1: 5, y0: -2, y1: 3 }
    const f = frameDrawing(w, h, 15, ext, ins)
    const px = (x: number) => ((x - f.left) / (f.right - f.left)) * w
    const py = (y: number) => ((f.top - y) / (f.top - f.bottom)) * h
    expect(px(ext.x0)).toBeGreaterThanOrEqual(ins.l - 0.5)
    expect(px(ext.x1)).toBeLessThanOrEqual(w - ins.r + 0.5)
    expect(py(ext.y1)).toBeGreaterThanOrEqual(ins.t - 0.5)
    expect(py(ext.y0)).toBeLessThanOrEqual(h - ins.b + 0.5)
  })

  it('does not blow a tiny drawing up past its zoom limit', () => {
    const f = frameDrawing(600, 500, 15, { x0: -0.1, x1: 0.1, y0: -0.1, y1: 0.1 }, { t: 40, r: 20, b: 40, l: 20 })
    expect(f.top - f.bottom).toBeGreaterThanOrEqual(15 / 2.2 - 1e-9)
  })
})
