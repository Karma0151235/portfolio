import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp } from '../progress'
import { beam, cone, cyl, person, riser, sway } from './parts'

/** The arena's first five minutes: entrance, onboarding kiosk, tutorial bay, then the location finder's pin over your bay. A vermilion path draws through them. */
export const wayfind: Builder = (root, { bays = 8 }, rand) => {
  const range = new Group(); range.position.set(1.5, 0, -2.6)
  range.add(sketchBox(bays * 1.1 + 0.2, 0.15, 1.8, { rand }))
  const roof = sketchBox(bays * 1.1 + 0.2, 0.12, 1.8, { rand }); roof.position.y = 2; range.add(roof)
  for (let i = 0; i <= bays; i++) { const w = sketchBox(0.1, 2, 1.8, { rand }); w.position.x = -bays * 0.55 + i * 1.1; range.add(w) }
  const gate = new Group(); gate.position.set(-6.5, 0, 2.6)
  ;[-0.8, 0.8].forEach((z) => { const p = sketchBox(0.3, 2, 0.3, { rand }); p.position.z = z; gate.add(p) })
  const l = sketchBox(0.4, 0.3, 2, { rand }); l.position.y = 2; gate.add(l)
  const kiosk = sketchBox(0.8, 1.4, 0.6, { rand }); kiosk.position.set(-3.4, 0, 2.2)
  const tut = sketchBox(1.6, 0.9, 1.4, { rand }); tut.position.set(-0.6, 0, 1.8)
  const target = 1.5 - bays * 0.55 + 5.5 * 1.1
  const pin = new Group(); pin.position.set(target, 2.4, -2.6); const c = cone(0.35, 0.8, rand, true); c.rotation.x = Math.PI; c.position.y = 0.8; pin.add(c); const cap = cyl(0.35, 0.35, rand, true); cap.position.y = 0.8; pin.add(cap)
  root.add(range, gate, kiosk, tut, pin)
  const pts: [number, number][] = [[-6.5, 2.6], [-3.4, 3], [-0.6, 2.9], [target, 0.2], [target, -1.6]]
  const path = pts.slice(0, -1).map((a, i) => { const b = beam(a, pts[i + 1], rand, { w: 0.28, h: 0.04, red: true }); root.add(b); return b })
  const visitor = person(rand, false, 0.8); root.add(visitor)
  const grow = riser([range, gate, kiosk, tut], 0, 0.35)
  return {
    update(p, t) {
      sway(root, -0.35, t, 0.06); grow(p)
      path.forEach((b, i) => { const k = clamp((p - 0.4 - i * 0.1) / 0.1); b.scale.set(Math.max(0.001, k), 1, 1); b.visible = k > 0 })
      pin.visible = p > 0.8; pin.position.y = 2.4 + Math.sin(t * 2) * 0.12
      const u = clamp((p - 0.4) / 0.45) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), f = u - k
      visitor.position.set(pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, 0, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f)
    },
    anchors: {
      entrance: () => new Vector3(-6.5, 2.2, 2.6), onboard: () => new Vector3(-3.4, 1.5, 2.2),
      tutorial: () => new Vector3(-0.6, 1, 1.8), bay: () => new Vector3(target, 3.4, -2.6),
    },
    lookY: 1,
  }
}
