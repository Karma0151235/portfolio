export type RoomId = 'contact' | 'experience' | 'projects' | 'education' | 'treasury' | 'repository' | 'songschool' | 'tracingfloor' | 'liftingyard' | 'chess' | 'almonry'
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
  // north of the nave, off the aisle: where the choir rehearses, and where the site's music comes from
  { id: 'songschool', label: 'Song School', index: '06', href: '/song-school', rect: [24, 4, 16, 12], h: 8, tone: 1, aside: true },
  // beside the Song School: where the masons drew the building's plans at full size, and where this site's are laid out
  { id: 'tracingfloor', label: 'Tracing Floor', index: '07', href: '/tracing-floor', rect: [10, 6, 14, 10], h: 7, tone: 1, aside: true },
  // on its own to the south, across from the transept's end and in line with its west wall, where the masons would have
  // worked: the stone, the crane, and the powerlifting
  { id: 'liftingyard', label: 'Lifting Yard', index: '08', href: '/lifting-yard', rect: [50, 78, 18, 13], h: 4, tag: [61, 84.5, 14.6], tone: 1, aside: true },
  // the west side of the cloister, off the south aisle: the one room where talking was allowed, and now where the chess is
  { id: 'chess', label: 'Chess Parlour', index: '09', href: '/chess', rect: [7, 60, 15, 12], h: 6, tag: [14.5, 66, 11.6], tone: 0, aside: true },
  // on the other side of the Song School: where things were given away to whoever needed them, and where the PDF editor is
  { id: 'almonry', label: 'Almonry', index: '10', href: '/almonry', rect: [40, 6, 10, 10], h: 7, tone: 0, aside: true },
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
