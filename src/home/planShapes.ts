import { Shape, Vector2 } from 'three'
import type { Room } from './plan'

/** The plan's rooms as three.js shapes, kept apart from plan.ts so pages without the model never load three.js. */

/** plan coords → shape coords (shape y becomes −z once rotated flat) */
export const W = (x: number, y: number) => new Vector2(x - 50, -(y - 38))

export function outlineShape(r: Pick<Room, 'rect' | 'oct' | 'apse'>, inset = 0): Shape {
  const s = new Shape()
  if (r.oct) {
    const [cx, cy, R] = r.oct
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8, p = W(cx + Math.cos(a) * (R - inset), cy + Math.sin(a) * (R - inset))
      if (i) s.lineTo(p.x, p.y); else s.moveTo(p.x, p.y)
    }
    s.closePath(); return s
  }
  const [a, b, w, h] = r.rect!
  let q = W(a + inset, b + inset); s.moveTo(q.x, q.y)
  if (r.apse) {
    q = W(a + w, b + inset); s.lineTo(q.x, q.y)
    const c = W(a + w, b + h / 2); s.absarc(c.x, c.y, h / 2 - inset, Math.PI / 2, -Math.PI / 2, true)
  } else {
    q = W(a + w - inset, b + inset); s.lineTo(q.x, q.y)
    q = W(a + w - inset, b + h - inset); s.lineTo(q.x, q.y)
  }
  q = W(a + inset, b + h - inset); s.lineTo(q.x, q.y)
  s.closePath(); return s
}

export function roomCenter(r: Room): Vector2 {
  if (r.oct) return W(r.oct[0], r.oct[1])
  const [a, b, w, h] = r.rect!
  return W(a + w / 2 + (r.apse ? h / 4 : 0), b + h / 2)
}

