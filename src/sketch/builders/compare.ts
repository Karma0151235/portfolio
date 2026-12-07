import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeOut } from '../progress'
import { riser, sway } from './parts'

/** Explain, compare: plan against actual with the variance boxed in vermilion, then the options side by side, one picked. */
export const compare: Builder = (root, { options = 3, pick = 1 }, rand) => {
  const plan = sketchBox(1, 4, 1, { rand }); plan.position.set(-6, 0, 0)
  const actual = sketchBox(1, 2.6, 1, { rand }); actual.position.set(-4.6, 0, 0)
  const variance = sketchBox(1.04, 1.4, 1.04, { rand, red: true }); variance.position.set(-4.6, 2.6, 0)
  root.add(plan, actual, variance)
  const opts = Array.from({ length: options }, (_, i) => {
    const g = new Group(); g.position.set(0.5 + i * 2.6, 0, 0)
    const plinth = sketchBox(2, 0.3, 2, { rand }); g.add(plinth)
    const hs = [0.6 + rand(), 0.6 + rand(), 0.6 + rand()]
    hs.forEach((h, j) => { const b = sketchBox(0.45, h, 0.45, { rand, red: i === pick }); b.position.set(-0.55 + j * 0.55, 0.3, 0); g.add(b) })
    root.add(g); return g
  })
  const grow = riser([plan, actual, ...opts], 0, 0.55)
  return {
    update(p, t) {
      sway(root, -0.35, t, 0.06); grow(p)
      variance.scale.y = Math.max(0.001, easeOut(clamp((p - 0.35) / 0.2)))
      opts.forEach((g, i) => { g.position.y = i === pick ? easeOut(clamp((p - 0.8) / 0.2)) * 0.5 : 0 })
    },
    anchors: {
      variance: () => new Vector3(-4.6, 3.3, 0), plan: () => new Vector3(-6, 4, 0),
      options: () => new Vector3(0.5, 1.2, 0), pick: () => new Vector3(0.5 + pick * 2.6, 2, 0),
    },
    lookY: 1.4,
  }
}
