import { Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeOut } from '../progress'

/** A stepped structure rising tier by tier; the top tier in vermilion. `podium` makes it three blocks side by side. */
export const platform: Builder = (root, { tiers = 3, podium = false }, rand) => {
  const parts = podium
    ? [[-2.6, 2.2, false], [0, 3.4, true], [2.6, 1.5, false]].map(([x, h, red]) => {
        const b = sketchBox(2.4, h as number, 2.4, { rand, red: red as boolean }); b.position.set(x as number, 0, 0); return { b, top: h as number }
      })
    : Array.from({ length: tiers }, (_, i) => {
        const w = 7 - i * (5 / tiers), h = 0.9
        const b = sketchBox(w, h, w * 0.7, { rand, red: i === tiers - 1 }); b.position.set(0, i * h, 0); return { b, top: (i + 1) * h }
      })
  parts.forEach(({ b }) => { b.scale.y = 0.001; root.add(b) })
  const top = Math.max(...parts.map((x) => x.top))
  return {
    update(p, t) {
      root.rotation.y = -0.6 + Math.sin(t * 0.17) * 0.1
      parts.forEach(({ b }, i) => { b.scale.y = Math.max(0.001, easeOut(clamp(p * 1.7 - i * 0.18))) })
    },
    anchors: { top: () => new Vector3(0, top + 0.2, 0), base: () => new Vector3(-3.5, 0.1, 2.4) },
    lookY: top / 2,
  }
}
