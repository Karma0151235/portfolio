import { siteCircle, siteReach } from './site'
import { CONTEXT_WALLS, ROOMS } from './plan'
import { outlineShape } from './planShapes'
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

  it('stays close round the square and its two buildings, so the sun arc still fits the frame', () => {
    expect(r).toBeLessThanOrEqual(66)
  })
})

describe('framing the model on a narrow screen', () => {
  it('reaches far enough from the turning centre to keep the bell in view as the model turns', () => {
    const [bx, by] = BELFRY_AT
    expect(siteReach()).toBeGreaterThanOrEqual(Math.hypot(bx - 50, by - 38) + 2)
    expect(siteReach()).toBeLessThan(75) // and no further, or the building shrinks for nothing
  })
})
