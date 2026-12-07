import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeInOut } from '../progress'
import { cyl, person, riser, sway } from './parts'

/** The brief on the table: explanation, trade-offs, recommended call, in three bands. The approver's stamp comes down on it. */
export const signoff: Builder = (root, _p, rand) => {
  const table = sketchBox(7, 0.15, 4, { rand }); table.position.y = 1; root.add(table)
  const doc = new Group(); doc.position.set(-0.6, 1.15, 0); doc.rotation.y = 0.12
  doc.add(sketchBox(3.4, 0.06, 2.6, { rand }))
  const bands = [[1.6, 0.9], [1.6, 0], [2.4, -0.9]].map(([w, z], i) => { const b = sketchBox(w, 0.08 + i * 0.04, 0.5, { rand, red: i === 2 }); b.position.set(-1.6 + w / 2 + 0.2, 0.06, z); doc.add(b); return b })
  root.add(doc)
  const stamp = new Group(); stamp.add(cyl(0.45, 0.25, rand, true)); const h = sketchBox(0.2, 0.9, 0.2, { rand, red: true }); h.position.y = 0.25; stamp.add(h)
  root.add(stamp)
  const who = person(rand, false, 1.1); who.position.set(1, 0, -2.8); root.add(who)
  const grow = riser([table, doc, ...bands, who], 0, 0.5)
  return {
    update(p, t) {
      sway(root, -0.4, t, 0.06); grow(p)
      const d = easeInOut(clamp((p - 0.6) / 0.3))
      stamp.position.set(1.2, 1.2 + (1 - d) * 2.4, -0.4)
    },
    anchors: { brief: () => new Vector3(-1.5, 1.3, 0.9), call: () => new Vector3(-0.4, 1.3, -0.9), stamp: () => new Vector3(1.2, 1.6, -0.4) },
    lookY: 1.4,
  }
}
