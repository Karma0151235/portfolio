import type { RoomId } from './plan'

/**
 * Where people walk on the plan (plan units, as in plan.ts). The routes cross walls at right angles, so every
 * crossing becomes an arched doorway (arches.ts), and pass between the columns, never through them.
 */
export type NodeId = keyof typeof NODES
export const NODES = {
  out: [-7, 38], contact: [3.5, 38],
  n0: [10, 38], n1: [18.5, 38], exp: [26, 38], n2: [33.5, 38], n3: [43.5, 38],
  x: [56, 38], e1: [70, 38], e2: [82, 38],
  pn: [56, 22], pn2: [56, 10], ps: [56, 61], ps2: [56, 67], tr: [68, 61],
  an1: [18.5, 19], tf: [18.5, 11], an2: [33.5, 19], ss: [33.5, 10],
  an3: [43.5, 19], al: [43.5, 11], as1: [18.5, 57], ch: [18.5, 65],
  // out through the end of the south transept and straight across to the yard
  ly: [56, 82],
} satisfies Record<string, [number, number]>

export const EDGES: [NodeId, NodeId][] = [
  ['out', 'contact'], ['contact', 'n0'], ['n0', 'n1'], ['n1', 'exp'], ['exp', 'n2'], ['n2', 'n3'], ['n3', 'x'],
  ['x', 'e1'], ['e1', 'e2'], ['x', 'pn'], ['pn', 'pn2'], ['x', 'ps'], ['ps', 'ps2'], ['ps', 'tr'],
  ['n1', 'an1'], ['an1', 'tf'], ['n2', 'an2'], ['an2', 'ss'],
  ['n3', 'an3'], ['an3', 'al'], ['n1', 'as1'], ['as1', 'ch'],
  ['ps2', 'ly'],
]

/** where a visit to each room pauses; the Repository stays hidden, so nobody is ever seen walking to it */
export const ROOM_NODE: Record<RoomId, NodeId | null> = {
  contact: 'contact', experience: 'exp', projects: 'x', education: 'e1', treasury: 'tr',
  songschool: 'ss', tracingfloor: 'tf', liftingyard: 'ly', chess: 'ch', almonry: 'al', repository: null,
}

const len = (a: NodeId, b: NodeId) => Math.hypot(NODES[a][0] - NODES[b][0], NODES[a][1] - NODES[b][1])
const adj = new Map<NodeId, NodeId[]>()
for (const [a, b] of EDGES) { adj.set(a, [...(adj.get(a) ?? []), b]); adj.set(b, [...(adj.get(b) ?? []), a]) }

/** shortest path from a to b along the edges (Dijkstra; the graph is tiny) */
export function between(a: NodeId, b: NodeId): NodeId[] {
  const dist = new Map<NodeId, number>([[a, 0]]), prev = new Map<NodeId, NodeId>(), open = new Set<NodeId>([a])
  while (open.size) {
    const u = [...open].reduce((m, n) => (dist.get(n)! < dist.get(m)! ? n : m))
    open.delete(u)
    if (u === b) break
    for (const v of adj.get(u) ?? []) {
      const d = dist.get(u)! + len(u, v)
      if (d < (dist.get(v) ?? Infinity)) { dist.set(v, d); prev.set(v, u); open.add(v) }
    }
  }
  const out: NodeId[] = [b]
  for (let u = b; u !== a; ) { u = prev.get(u)!; out.unshift(u) }
  return out
}

/**
 * A visit as a walk: in at the west door, to each room's node in the order the visitor opened them (shortest
 * way between), out again. `stops` are the indices in `path` where the walker pauses: the rooms they visited.
 */
export function route(rooms: RoomId[]): { path: NodeId[]; stops: number[] } {
  const targets: NodeId[] = []
  for (const r of rooms) { const n = ROOM_NODE[r]; if (n && n !== targets[targets.length - 1]) targets.push(n) }
  if (!targets.length) targets.push('exp')
  const path: NodeId[] = ['out'], stops: number[] = []
  for (const t of [...targets, 'out' as NodeId]) {
    path.push(...between(path[path.length - 1], t).slice(1))
    if (t !== 'out') stops.push(path.length - 1)
  }
  return { path, stops }
}

/** the closest point to `p` on the walk: segment `seg` runs path[seg] → path[seg + 1], `t` along it */
export function nearestOnRoute(path: NodeId[], p: [number, number]): { seg: number; t: number } {
  let best = { seg: 0, t: 0 }, bd = Infinity
  for (let i = 0; i < path.length - 1; i++) {
    const [x1, y1] = NODES[path[i]], [x2, y2] = NODES[path[i + 1]], dx = x2 - x1, dy = y2 - y1
    const l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((p[0] - x1) * dx + (p[1] - y1) * dy) / l2)) : 0
    const d = Math.hypot(x1 + t * dx - p[0], y1 + t * dy - p[1])
    if (d < bd) { bd = d; best = { seg: i, t } }
  }
  return best
}
