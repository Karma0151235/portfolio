import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { setOpacity, sketchBox } from '../sketchBox'
import { clamp, easeInOut, easeOut } from '../progress'

/** `keep + drop` sheets: the dropped ones fall away, the kept ones align into a spine; an XL gate rises and initiatives flow through it. */
export const spineGate: Builder = (root, { keep = 50, drop = 40 }, rand) => {
  const total = keep + drop
  let dx = 0, dz = 0, slot = 0
  const sheets = Array.from({ length: total }, (_, i) => {
    dx += (rand() - 0.42) * 0.11; dz += (rand() - 0.5) * 0.09
    const kept = Math.floor((i * keep) / total) !== Math.floor(((i + 1) * keep) / total) || keep === total
    const s = sketchBox(3, 0.07, 2.2, { rand, fade: !kept })
    const from = { x: -4 + dx, y: i * 0.085, z: dz, r: (rand() - 0.5) * 0.35 }
    s.position.set(from.x, from.y, from.z); s.rotation.y = from.r; root.add(s)
    return { s, kept, from, slot: kept ? slot++ : -1, drift: (rand() - 0.5) * 6 }
  })
  const spineH = keep * 0.1 + 0.6
  const spine = sketchBox(0.12, spineH, 0.12, { rand, red: true }); spine.position.set(-5.7, 0, -1.25); spine.scale.y = 0.001; root.add(spine)
  const gate = new Group(); gate.position.set(3.6, 0, 0.4); root.add(gate)
  const p1 = sketchBox(0.55, 4.2, 0.55, { rand }), p2 = sketchBox(0.55, 4.2, 0.55, { rand }), lintel = sketchBox(4.2, 0.55, 0.7, { rand, red: true })
  p1.position.set(-1.8, 0, 0); p2.position.set(1.8, 0, 0); lintel.position.set(0, 4.2, 0); gate.add(p1, p2, lintel); gate.scale.y = 0.001
  const flow = Array.from({ length: 12 }, (_, i) => {
    const xl = i % 4 === 0, s = xl ? 0.8 : 0.38
    const c = sketchBox(s, s, s, { rand, red: xl }); c.visible = false; root.add(c)
    return { c, xl, off: i / 12 }
  })
  return {
    update(p, t) {
      root.rotation.y = -0.5 + Math.sin(t * 0.16) * 0.1
      const k = easeInOut(clamp(p * 1.6 - 0.15))
      for (const o of sheets) {
        if (o.kept) {
          o.s.position.set(o.from.x + (-4 - o.from.x) * k, o.from.y + (o.slot * 0.1 - o.from.y) * k, o.from.z * (1 - k))
          o.s.rotation.y = o.from.r * (1 - k)
        } else {
          const f = clamp(k * 1.4)
          o.s.position.set(o.from.x + o.drift * f * 0.3, o.from.y * (1 - f), o.from.z + o.drift * f * 0.2)
          setOpacity(o.s, 1 - f)
        }
      }
      spine.scale.y = Math.max(0.001, easeOut(clamp(p * 1.8 - 0.7)))
      gate.scale.y = Math.max(0.001, easeOut(clamp(p * 1.8 - 0.55)))
      const g = clamp(p * 2 - 1)
      for (const o of flow) {
        o.c.visible = g > 0
        const u = (t * 0.09 + o.off) % 1
        let z = -6 + u * 12
        if (o.xl && z > -0.9) z = -0.9 - ((o.off * 2) % 1.6)
        o.c.position.set(3.6 + (o.xl ? 0 : (o.off - 0.5) * 0.8), 0, z)
        o.c.scale.setScalar(Math.max(0.001, g))
      }
    },
    anchors: {
      spine: () => new Vector3(-4, keep * 0.1 + 0.15, 0),
      spineTop: () => new Vector3(-5.7, spineH * spine.scale.y, -1.25),
      gate: () => new Vector3(3.6, 4.5 * gate.scale.y, 0.4),
    },
  }
}
