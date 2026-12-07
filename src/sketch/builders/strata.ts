import { Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeOut } from '../progress'

/** Ground section: `layers` stacked bottom-up, with piers of the building above resting on the top stratum. */
export const strata: Builder = (root, { layers = [] }: { layers: { label: string; thickness: number }[] }, rand) => {
  let y = 0
  const slabs = layers.map((l, i) => {
    const s = sketchBox(14, l.thickness, 8, { rand, red: i === layers.length - 1 && false }); s.position.y = y; s.scale.y = 0.001; root.add(s)
    const mid = y + l.thickness / 2; y += l.thickness
    return { s, mid }
  })
  const top = y
  const piers = [-5, -1.7, 1.7, 5].map((x) => {
    const pier = sketchBox(0.6, 3.2, 0.6, { rand }); pier.position.set(x, top, 0); pier.scale.y = 0.001; root.add(pier); return pier
  })
  return {
    update(p, t) {
      root.rotation.y = -0.55 + Math.sin(t * 0.12) * 0.06
      slabs.forEach(({ s }, i) => { s.scale.y = Math.max(0.001, easeOut(clamp(p * 1.6 - i * 0.14))) })
      piers.forEach((pr, i) => { pr.scale.y = Math.max(0.001, easeOut(clamp(p * 1.8 - 0.7 - i * 0.04))) })
    },
    anchors: {
      ...Object.fromEntries(slabs.map(({ mid }, i) => [`layer${i}`, () => new Vector3(7, mid, 4)])),
      piers: () => new Vector3(5, top + 3.2, 0),
    },
    lookY: top / 2 + 0.8,
  }
}
