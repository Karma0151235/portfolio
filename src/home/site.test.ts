import { siteCircle } from './site'
import { CONTEXT_WALLS, ROOMS, outlineShape } from './plan'
import { BELFRY_AT } from './belfry'

describe('the sun study ring', () => {
  const { x, y, r } = siteCircle()
  const inside = (px: number, py: number) => Math.hypot(px - x, py - y) <= r - 1.5

  it('takes in the whole building, apse and octagon included', () => {
    for (const room of [...ROOMS.filter((m) => m.rect || m.oct), ...CONTEXT_WALLS]) {
      // outlineShape draws in model x / -z; back to plan units
      for (const p of outlineShape(room).getPoints(24)) expect(inside(p.x + 50, 38 - p.y)).toBe(true)
    }
  })

  it('takes in the bell-cote on the lawn', () => {
    for (const [dx, dy] of [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]]) expect(inside(BELFRY_AT[0] + dx, BELFRY_AT[1] + dy)).toBe(true)
  })

  it('stays about the size it was, so the sun arc still fits the frame', () => {
    expect(r).toBeLessThanOrEqual(62)
  })
})
