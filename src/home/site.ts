import { CONTEXT_WALLS, ROOMS, outlineShape } from './plan'
import { BELFRY_AT } from './belfry'

/**
 * The circle the sun study is drawn on, in plan units: centred on the middle of everything on the site (the
 * building, the octagon, the bell-cote out on the lawn) and just wide enough to take it all in.
 */
export function siteCircle(): { x: number; y: number; r: number } {
  const pts: [number, number][] = []
  for (const room of [...ROOMS.filter((m) => m.rect || m.oct), ...CONTEXT_WALLS])
    for (const p of outlineShape(room).getPoints(24)) pts.push([p.x + 50, 38 - p.y])
  for (const dx of [-2.5, 2.5]) for (const dy of [-2.5, 2.5]) pts.push([BELFRY_AT[0] + dx, BELFRY_AT[1] + dy])
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
  const x = (Math.min(...xs) + Math.max(...xs)) / 2, y = (Math.min(...ys) + Math.max(...ys)) / 2
  const far = Math.max(...pts.map(([px, py]) => Math.hypot(px - x, py - y)))
  return { x, y, r: Math.ceil(far + 3) }
}
