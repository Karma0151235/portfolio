import { Shape, Vector2 } from 'three'

export type RoomId = 'contact' | 'experience' | 'projects' | 'education' | 'treasury' | 'repository' | 'songschool' | 'tracingfloor'
export type Room = {
  id: RoomId; label: string; index: string; href: string; h: number
  /** plan units (x 0..100, y 0..76): [x, y, w, h] */
  rect?: [number, number, number, number]
  /** octagon: [cx, cy, radius] */
  oct?: [number, number, number]
  apse?: boolean; hidden?: boolean
  /** on the plan, but left out of the list of rooms under it: the side rooms you find by looking */
  aside?: boolean
  /** reverb size for the entry tone */
  tone: 0 | 1 | 2
}

export const ROOMS: Room[] = [
  { id: 'contact', label: 'Contact', index: '04', href: '/contact', rect: [0, 30, 7, 16], h: 6, tone: 0 },
  { id: 'experience', label: 'Experience', index: '01', href: '/experience', rect: [7, 22, 43, 32], h: 11, tone: 2 },
  { id: 'projects', label: 'Projects', index: '02', href: '/projects', rect: [50, 6, 12, 64], h: 13, tone: 2 },
  { id: 'education', label: 'Education', index: '03', href: '/education', rect: [62, 22, 18, 32], h: 11, apse: true, tone: 1 },
  { id: 'treasury', label: 'Treasury', index: '05', href: '/treasury', rect: [62, 54, 12, 11], h: 7, tone: 1 },
  // north of the nave, off the aisle: where the choir rehearses, and where the site's music comes from
  { id: 'songschool', label: 'Song School', index: '06', href: '/song-school', rect: [24, 4, 16, 12], h: 8, tone: 1, aside: true },
  // beside the Song School: where the masons drew the building's plans at full size, and where this site's are laid out
  { id: 'tracingfloor', label: 'Tracing Floor', index: '07', href: '/tracing-floor', rect: [10, 6, 14, 10], h: 7, tone: 1, aside: true },
  { id: 'repository', label: 'Repository', index: '∗', href: '/repository', oct: [33, 71, 5.2], h: 7, hidden: true, tone: 0 },
]

/** low context walls: aisles and cloister walk */
export const CONTEXT_WALLS: { rect: [number, number, number, number]; h: number }[] = [
  { rect: [7, 16, 43, 6], h: 4 }, { rect: [7, 54, 43, 6], h: 4 }, { rect: [22, 60, 24, 4], h: 2.5 },
]

export function columns(): [number, number][] {
  const out: [number, number][] = []
  for (let x = 11; x < 50; x += 5) out.push([x, 22], [x, 54])
  for (let y = 10; y < 70; y += 6) if (y < 22 || y > 54) out.push([50, y], [62, y])
  return out
}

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

export function roomBBox(r: Room): [number, number, number, number] {
  if (r.oct) { const [cx, cy, R] = r.oct; return [cx - R, cy - R, 2 * R, 2 * R] }
  const [a, b, w, h] = r.rect!
  return [a, b, w + (r.apse ? h / 2 : 0), h]
}
