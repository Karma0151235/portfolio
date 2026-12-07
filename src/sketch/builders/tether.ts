import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp } from '../progress'
import { lines, riser, sway } from './parts'

/** A portal of figures, each one tied by a vermilion tether to the source sheet it came from, laid out around it. */
export const tether: Builder = (root, { count = 12 }, rand) => {
  const base = sketchBox(5.4, 0.35, 2.4, { rand }); root.add(base)
  const bars = Array.from({ length: count }, (_, i) => {
    const h = 0.4 + rand() * 1.8, b = sketchBox(0.3, h, 0.3, { rand }); b.position.set(-2.4 + (i % 6) * 0.95, 0.35, i < 6 ? -0.5 : 0.5); root.add(b)
    return { b, top: new Vector3(b.position.x, 0.35 + h, b.position.z) }
  })
  const sheets = bars.map((_, i) => {
    const a = (i / count) * Math.PI * 2 + 0.2, s = new Group(); s.position.set(Math.cos(a) * 7, 0, Math.sin(a) * 4.2); s.rotation.y = rand() * 3
    s.add(sketchBox(1, 0.05, 0.75, { rand })); root.add(s); return s
  })
  const tethers = lines(bars.map(({ top }, i) => [top, sheets[i].position.clone().setY(0.06)] as [Vector3, Vector3]), true)
  root.add(tethers)
  const grow = riser([base, ...bars.map((x) => x.b), ...sheets], 0, 0.6)
  return {
    update(p, t) {
      sway(root, -0.35, t, 0.06); grow(p)
      tethers.geometry.setDrawRange(0, Math.round(clamp((p - 0.55) / 0.35) * count) * 2)
    },
    anchors: { portal: () => new Vector3(0, 2, 0), source: () => sheets[1].position.clone().setY(0.1), figure: () => bars[1].top.clone() },
    lookY: 0.8,
  }
}
