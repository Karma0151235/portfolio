import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox, setOpacity } from '../sketchBox'
import { clamp, easeOut } from '../progress'
import { person, cyl, riser, sway } from './parts'

/** An executive table. The slide deck is pushed aside (fading); a small working machine rises in the middle and runs. */
export const boardroom: Builder = (root, { seats = 8 }, rand) => {
  const table = sketchBox(8, 0.12, 2.6, { rand }); table.position.y = 1.05; root.add(table)
  ;[[-3.6, -1], [3.6, -1], [-3.6, 1], [3.6, 1]].forEach(([x, z]) => { const l = sketchBox(0.12, 1.05, 0.12, { rand }); l.position.set(x, 0, z); table.add(l); l.position.y = -1.05 })
  const people = Array.from({ length: seats }, (_, i) => {
    const side = i % 2 ? 1 : -1, x = -3 + Math.floor(i / 2) * (6 / Math.max(1, seats / 2 - 1))
    const g = person(rand); g.position.set(x, 0, side * 2); g.rotation.y = side > 0 ? Math.PI : 0; root.add(g); return g
  })
  const deck = new Group(); deck.position.set(-3.2, 1.17, 0.4)
  for (let i = 0; i < 8; i++) { const s = sketchBox(1, 0.04, 0.7, { rand, fade: true }); s.position.y = i * 0.05; s.rotation.y = (rand() - 0.5) * 0.2; deck.add(s) }
  root.add(deck)
  const model = new Group(); model.position.set(0.6, 1.17, 0)
  const base = sketchBox(1.8, 0.2, 1.2, { rand, red: true }); model.add(base)
  const tower = sketchBox(0.4, 1.1, 0.4, { rand, red: true }); tower.position.set(-0.5, 0.2, 0); model.add(tower)
  const rotor = new Group(); rotor.position.set(0.35, 0.2, 0); rotor.add(cyl(0.38, 0.18, rand, true, 8))
  const arm = sketchBox(1.1, 0.08, 0.12, { rand, red: true }); arm.position.y = 0.2; rotor.add(arm); model.add(rotor)
  root.add(model)
  const grow = riser([table, ...people], 0, 0.5)
  return {
    update(p, t) {
      sway(root, -0.55, t); grow(p)
      deck.children.forEach((s) => setOpacity(s as Group, 1 - clamp((p - 0.45) / 0.3) * 0.82))
      deck.position.x = -3.2 - clamp((p - 0.45) / 0.3) * 0.6
      model.scale.setScalar(Math.max(0.001, easeOut(clamp((p - 0.55) / 0.3))))
      rotor.rotation.y = t * 1.2
    },
    anchors: { poc: () => new Vector3(0.6, 1.8, 0), deck: () => new Vector3(-3.8, 1.4, 0.4), table: () => new Vector3(3, 1.1, 1.3) },
    lookY: 1.1,
  }
}
