export type RoomId = 'contact' | 'experience' | 'projects' | 'education' | 'treasury' | 'repository' | 'songschool' | 'tracingfloor' | 'liftingyard'
export type Room = {
  id: RoomId; label: string; index: string; href: string; h: number
  /** plan units (x 0..100, y 0..76): [x, y, w, h] */
  rect?: [number, number, number, number]
  /** octagon: [cx, cy, radius] */
  oct?: [number, number, number]
  apse?: boolean; hidden?: boolean
  /** on the plan, but left out of the list of rooms under it: the side rooms you find by looking */
  aside?: boolean
  /** where its name floats, when something in the room stands taller than its walls: plan x, y, and height */
  tag?: [number, number, number]
  /** reverb size for the entry tone */
  tone: 0 | 1 | 2
}

export const ROOMS: Room[] = [
  { id: 'contact', label: 'Contact', index: '04', href: '/contact', rect: [0, 30, 7, 16], h: 6, tone: 0 },
  { id: 'experience', label: 'Experience', index: '01', href: '/experience', rect: [7, 22, 43, 32], h: 11, tone: 2 },
  { id: 'projects', label: 'Projects', index: '02', href: '/projects', rect: [50, 6, 12, 64], h: 13, tone: 2 },
  { id: 'education', label: 'Education', index: '03', href: '/education', rect: [62, 22, 18, 32], h: 11, apse: true, tone: 1 },
  { id: 'treasury', label: 'Treasury', index: '05', href: '/treasury', rect: [62, 54, 12, 11], h: 7, tone: 1 },
  // its own building on the square before the west door: where the choir rehearses, and where the site's music comes from
  { id: 'songschool', label: 'Song School', index: '06', href: '/song-school', rect: [-17, 58, 15, 12], h: 7, tag: [-4, 64.4, 15.4], tone: 1, aside: true },
  // north of the nave, off the aisle: where the masons drew the building's plans at full size, and where this site's are laid out
  { id: 'tracingfloor', label: 'Tracing Floor', index: '07', href: '/tracing-floor', rect: [10, 6, 14, 10], h: 7, tone: 1, aside: true },
  // across the square from it, where the stone came in and the crane stands: the powerlifting
  { id: 'liftingyard', label: 'Lifting Yard', index: '08', href: '/lifting-yard', rect: [5, 75, 16, 13], h: 4, tag: [14, 83.4, 9.4], tone: 1, aside: true },
  { id: 'repository', label: 'Repository', index: '∗', href: '/repository', oct: [33, 71, 5.2], h: 7, hidden: true, tone: 0 },
]

/** low context walls: aisles and cloister walk */
export const CONTEXT_WALLS: { rect: [number, number, number, number]; h: number }[] = [
  { rect: [7, 16, 43, 6], h: 4 }, { rect: [7, 54, 43, 6], h: 4 }, { rect: [22, 60, 24, 4], h: 2.5 },
]

/** everything on the plan with a margin round it, as an SVG viewBox */
export function planBox(margin: number): string {
  const b = [...ROOMS.map(roomBBox), ...CONTEXT_WALLS.map((w) => w.rect)]
  const x = Math.min(...b.map((r) => r[0])), y = Math.min(...b.map((r) => r[1]))
  return [x - margin, y - margin, Math.max(...b.map((r) => r[0] + r[2])) - x + 2 * margin, Math.max(...b.map((r) => r[1] + r[3])) - y + 2 * margin].join(' ')
}

export function columns(): [number, number][] {
  const out: [number, number][] = []
  for (let x = 11; x < 50; x += 5) out.push([x, 22], [x, 54])
  for (let y = 10; y < 70; y += 6) if (y < 22 || y > 54) out.push([50, y], [62, y])
  return out
}

export function roomBBox(r: Room): [number, number, number, number] {
  if (r.oct) { const [cx, cy, R] = r.oct; return [cx - R, cy - R, 2 * R, 2 * R] }
  const [a, b, w, h] = r.rect!
  return [a, b, w + (r.apse ? h / 2 : 0), h]
}
