import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { person, riser, sway } from './parts'

/** Presented, not just built: a stage with the product on it, the people who would use it in the front row, and the podium. */
export const audience: Builder = (root, { rows = 3, guests = 3, place = 3 }, rand) => {
  const stage = sketchBox(6, 0.5, 2.6, { rand }); stage.position.set(0, 0, -2.2); root.add(stage)
  const product = new Group(); product.position.set(-0.6, 0.5, -2.2)
  ;[[0, 1.4, 1.2], [1.1, 0.8, 0.9], [-1.1, 1, 0.9]].forEach(([x, h, w]) => { const b = sketchBox(w, h, w, { rand, red: true }); b.position.x = x; product.add(b) })
  root.add(product)
  const presenter = person(rand); presenter.position.set(2, 0.5, -2); presenter.rotation.y = Math.PI * 0.15; root.add(presenter)
  const seats: Group[] = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < 7; c++) {
    const s = sketchBox(0.55, 0.45, 0.5, { rand }); s.position.set(-3 + c, 0, 1.2 + r * 1.1); root.add(s); seats.push(s)
  }
  const front = Array.from({ length: guests }, (_, i) => { const g = person(rand, false, 1.15); g.position.set(-1 + i, 0, 0.3); root.add(g); return g })
  const podium = new Group(); podium.position.set(5.4, 0, 1.2)
  ;[[0, 1.4], [-1, 1], [1, 0.65]].forEach(([x, h], i) => { const b = sketchBox(0.95, h, 0.95, { rand, red: i === place - 1 }); b.position.x = x; podium.add(b) })
  root.add(podium)
  const grow = riser([stage, product, presenter, ...seats, ...front, podium], 0, 0.75)
  return {
    update(p, t) { sway(root, -0.5, t); grow(p) },
    anchors: {
      stage: () => new Vector3(-0.6, 2, -2.2), front: () => new Vector3(0, 1.4, 0.3),
      third: () => new Vector3(6.4, 0.75, 1.2), podium: () => new Vector3(5.4, 1.5, 1.2),
    },
    lookY: 0.9,
  }
}
