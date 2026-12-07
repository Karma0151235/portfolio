import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp } from '../progress'
import { beam, cyl, riser, sway } from './parts'

/**
 * Specialists around one store: a vector-store drum in the middle, an agent kiosk per part of the analysis joined to it,
 * an audit gate the combined output must pass, then the brief.
 */
export const agents: Builder = (root, { count = 5 }, rand) => {
  const store = cyl(1.3, 1.6, rand); store.position.set(-1.5, 0, 0); root.add(store)
  const ring: Group[] = [], links: Group[] = []
  const pos: [number, number][] = []
  for (let i = 0; i < count; i++) {
    const a = Math.PI * 0.55 + (i / (count - 1)) * Math.PI * 0.9, x = -1.5 + Math.cos(a) * 4.3, z = Math.sin(a) * 3.2
    const k = sketchBox(1, 1.4 + rand() * 0.6, 1, { rand }); k.position.set(x, 0, z); root.add(k); ring.push(k); pos.push([x, z])
    const l = beam([x, z], [-1.5, 0], rand, { y: 0.3, w: 0.18 }); root.add(l); links.push(l)
  }
  const out = beam([-0.2, 0], [3.6, 0], rand, { y: 0.3, w: 0.22 }); root.add(out)
  const gate = new Group(); gate.position.set(3.9, 0, 0)
  ;[-0.9, 0.9].forEach((z) => { const post = sketchBox(0.25, 2.4, 0.25, { rand, red: true }); post.position.z = z; gate.add(post) })
  const lintel = sketchBox(0.35, 0.25, 2.1, { rand, red: true }); lintel.position.y = 2.4; gate.add(lintel); root.add(gate)
  const brief = sketchBox(1.6, 0.12, 1.2, { rand, red: true }); brief.position.set(6.2, 0, 0); root.add(brief)
  const packets = pos.map(() => { const b = sketchBox(0.28, 0.28, 0.28, { rand, red: true }); root.add(b); return b })
  const grow = riser([store, ...links, ...ring, out, gate, brief], 0, 0.7)
  return {
    update(p, t) {
      sway(root, -0.42, t, 0.06); grow(p)
      const live = clamp((p - 0.65) / 0.2)
      packets.forEach((b, i) => {
        const u = (t * 0.25 + i / packets.length) % 1, [x, z] = pos[i]
        // kiosk → store → gate → brief
        if (u < 0.5) { const f = u / 0.5; b.position.set(x + (-1.5 - x) * f, 0.55, z * (1 - f)) }
        else { const f = (u - 0.5) / 0.5; b.position.set(-1.5 + 7.7 * f, 0.55, 0) }
        b.scale.setScalar(Math.max(0.001, live))
      })
    },
    anchors: {
      store: () => new Vector3(-1.5, 1.7, 0), agent: () => new Vector3(pos[0][0], 1.8, pos[0][1]),
      audit: () => new Vector3(3.9, 2.6, 0), brief: () => new Vector3(6.2, 0.2, 0),
    },
    lookY: 1,
  }
}
