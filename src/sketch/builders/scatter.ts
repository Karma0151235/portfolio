import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeInOut, easeOut } from '../progress'
import { person } from './parts'

/**
 * Scattered pieces (sheets or blocks). `ordered` animates them into a tidy grid with a red tether each; `wander` drifts them.
 * `entrance`: a gate at the front with a first-time visitor (vermilion) just inside it, facing the scattered bays.
 */
export const scatter: Builder = (root, { count = 40, ordered = false, sheets = false, wander = false, entrance = false }, rand) => {
  const cols = Math.ceil(Math.sqrt(count * 1.6))
  const items = Array.from({ length: count }, (_, i) => {
    const g = new Group()
    const piece = sheets ? sketchBox(1.1, 0.06, 0.8, { rand }) : sketchBox(0.5, 0.5 + rand() * 0.6, 0.5, { rand })
    g.add(piece)
    let tether: Group | null = null
    if (ordered) { tether = sketchBox(0.05, 0.9, 0.05, { rand, red: true }); tether.position.y = 0.08; g.add(tether) }
    const from = { x: (rand() - 0.5) * 13, z: (rand() - 0.5) * 8, r: rand() * Math.PI }
    const to = { x: -5.6 + (i % cols) * (11.2 / Math.max(1, cols - 1)), z: -2.6 + Math.floor(i / cols) * 1.3 }
    g.position.set(from.x, 0, from.z); g.rotation.y = from.r; g.scale.y = 0.001; root.add(g)
    return { g, from, to, tether, ph: rand() * 6 }
  })
  let gate: Group | null = null, visitor: Group | null = null
  if (entrance) {
    gate = new Group(); gate.position.set(0, 0, 6)
    ;[-1.2, 1.2].forEach((x) => { const post = sketchBox(0.3, 2.4, 0.3, { rand }); post.position.x = x; gate!.add(post) })
    const lintel = sketchBox(2.9, 0.3, 0.4, { rand }); lintel.position.y = 2.4; gate.add(lintel)
    visitor = person(rand, true, 1.3); visitor.position.set(0.3, 0, 4.6); visitor.rotation.y = Math.PI
    gate.scale.y = visitor.scale.y = 0.001; root.add(gate, visitor)
  }
  return {
    update(p, t) {
      root.rotation.y = -0.5 + Math.sin(t * 0.16) * 0.1
      if (gate && visitor) { gate.scale.y = Math.max(0.001, easeOut(clamp(p * 2))); visitor.scale.y = Math.max(0.001, easeOut(clamp(p * 2 - 0.5))); visitor.rotation.y = Math.PI + Math.sin(t * 0.9) * 0.5 }
      const k = ordered ? easeInOut(clamp(p * 1.6 - 0.3)) : 0
      items.forEach((o, i) => {
        o.g.scale.y = Math.max(0.001, easeOut(clamp(p * 1.8 - i * (0.5 / items.length))))
        const wx = wander ? Math.sin(t * 0.5 + o.ph) * 0.3 : 0, wz = wander ? Math.cos(t * 0.4 + o.ph) * 0.3 : 0
        o.g.position.set(o.from.x + (o.to.x - o.from.x) * k + wx, 0, o.from.z + (o.to.z - o.from.z) * k + wz)
        o.g.rotation.y = o.from.r * (1 - k)
        if (o.tether) o.tether.scale.y = Math.max(0.001, k)
      })
    },
    anchors: { cluster: () => new Vector3(0, 0.9, 0), visitor: () => new Vector3(0.3, 1.6, 4.6) },
    lookY: 0.6,
  }
}
