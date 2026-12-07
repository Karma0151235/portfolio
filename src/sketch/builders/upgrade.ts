import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp } from '../progress'
import { cone, cyl, riser, sway } from './parts'

/**
 * Right answers move you up: plinths rising left to right, each with a bigger vehicle (bike, car, bus, plane, rocket).
 * Question cards circle back around the climb: spaced repetition.
 */
export const upgrade: Builder = (root, _p, rand) => {
  const wheel = (x: number, z: number, r = 0.22) => { const w = cyl(r, 0.08, rand, false, 8); w.rotation.x = Math.PI / 2; w.position.set(x, r, z); return w }
  const vehicles: ((g: Group) => void)[] = [
    (g) => { g.add(wheel(-0.35, 0), wheel(0.35, 0)); const f = sketchBox(0.8, 0.08, 0.08, { rand }); f.position.y = 0.4; g.add(f) },
    (g) => { const b = sketchBox(1.3, 0.4, 0.7, { rand }); b.position.y = 0.2; g.add(b); const c = sketchBox(0.7, 0.3, 0.6, { rand }); c.position.y = 0.6; g.add(c); g.add(wheel(-0.4, 0.36), wheel(0.4, 0.36)) },
    (g) => { const b = sketchBox(1.9, 0.8, 0.8, { rand }); b.position.y = 0.2; g.add(b); g.add(wheel(-0.6, 0.42), wheel(0.6, 0.42)) },
    (g) => { const b = sketchBox(1.8, 0.35, 0.35, { rand }); b.position.y = 0.5; g.add(b); const w = sketchBox(0.45, 0.06, 2, { rand }); w.position.y = 0.6; g.add(w); const tl = sketchBox(0.3, 0.45, 0.06, { rand }); tl.position.set(-0.8, 0.85, 0); g.add(tl) },
    (g) => { g.add(cyl(0.35, 1.6, rand, true, 10)); const n = cone(0.35, 0.8, rand, true, 10); n.position.y = 1.6; g.add(n); [-1, 1].forEach((s) => { const f = sketchBox(0.06, 0.5, 0.5, { rand, red: true }); f.position.set(0, 0, s * 0.4); g.add(f) }) },
  ]
  const stands = vehicles.map((make, i) => {
    const h = 0.4 + i * 0.6, x = -6 + i * 3, plinth = sketchBox(2.2, h, 1.8, { rand }); plinth.position.set(x, 0, 0); root.add(plinth)
    const v = new Group(); v.position.set(x, h, 0); make(v); root.add(v)
    return { plinth, v, top: new Vector3(x, h + 1, 0) }
  })
  const cards = Array.from({ length: 6 }, () => { const c = sketchBox(0.4, 0.04, 0.3, { rand }); root.add(c); return c })
  const grow = riser(stands.flatMap((s) => [s.plinth, s.v]), 0, 0.85)
  return {
    update(p, t) {
      sway(root, -0.3, t, 0.06); grow(p)
      cards.forEach((c, i) => {
        // each card loops ahead and drops back: what you get wrong comes round again
        const u = (t * 0.08 + i / cards.length) % 1, a = u * Math.PI * 2
        c.position.set(Math.cos(a) * 7.5, 3 + Math.sin(a * 2) * 0.6, Math.sin(a) * 2.6); c.rotation.y = a
        c.visible = p > 0.5; c.scale.setScalar(clamp((p - 0.5) / 0.2) + 0.001)
      })
    },
    anchors: { start: () => stands[0].top.clone(), rocket: () => stands[4].top.clone().setY(stands[4].top.y + 1.4), cards: () => new Vector3(7.5, 3, 0) },
    lookY: 1.6,
  }
}
