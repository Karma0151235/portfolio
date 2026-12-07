import { Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeOut } from '../progress'

/** Stations in a line joined by a conduit; a packet travels through, pausing at `gateAt` (a human check). */
export const pipeline: Builder = (root, { stations = ['A', 'B', 'C'], gateAt = -1 }: { stations: string[]; gateAt?: number }, rand) => {
  const n = stations.length, gap = 14 / Math.max(1, n - 1)
  const xs = stations.map((_, i) => -7 + i * gap)
  const hs = stations.map((_, i) => (i === gateAt ? 2.6 : 1.2 + rand() * 1.4))
  const boxes = stations.map((_, i) => {
    const b = sketchBox(1.6, hs[i], 1.6, { rand, red: i === gateAt || i === n - 1 }); b.position.set(xs[i], 0, 0); b.scale.y = 0.001; root.add(b)
    return b
  })
  const links = xs.slice(0, -1).map((x) => {
    const l = sketchBox(gap - 1.6, 0.14, 0.3, { rand }); l.position.set(x + gap / 2, 0.45, 0); l.scale.y = 0.001; root.add(l)
    return l
  })
  const packet = sketchBox(0.45, 0.45, 0.45, { rand, red: true }); packet.visible = false; root.add(packet)
  return {
    update(p, t) {
      root.rotation.y = -0.45 + Math.sin(t * 0.17) * 0.08
      boxes.forEach((b, i) => { b.scale.y = Math.max(0.001, easeOut(clamp(p * 1.7 - i * 0.12))) })
      links.forEach((l, i) => { l.scale.y = Math.max(0.001, easeOut(clamp(p * 1.7 - 0.1 - i * 0.12))) })
      const g = clamp(p * 2 - 1); packet.visible = g > 0
      let u = (t * 0.12) % 1
      if (gateAt >= 0) { const gu = gateAt / (n - 1); if (u > gu - 0.03 && u < gu + 0.12) u = gu }
      packet.position.set(-7 + u * 14, 0.6, 0.9); packet.scale.setScalar(Math.max(0.001, g))
    },
    anchors: Object.fromEntries(xs.map((x, i) => [`station${i}`, () => new Vector3(x, hs[i] * boxes[i].scale.y + 0.15, 0)])),
    lookY: 1.2,
  }
}
