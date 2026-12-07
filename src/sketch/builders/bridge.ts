import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeOut } from '../progress'
import { buildTowers, riseTowers } from './towers'

/** Towers with a small red proof structure beside each; `spans` > 0 adds an aqueduct joining them. */
export const bridge: Builder = (root, { towers: count = 12, spans = 0 }, rand) => {
  const set = buildTowers(root, count, rand, false)
  const pocs = set.map((o) => {
    const c = sketchBox(0.55, 0.55, 0.55, { rand, red: true }); c.position.set(o.x + 0.4, 0, o.z + 1.1); c.scale.setScalar(0.001); root.add(c)
    return c
  })
  const deck = new Group(); root.add(deck)
  const arches: Group[] = []
  for (let i = 0; i < Math.min(spans, count - 1); i++) {
    const a = set[i], b = set[i + 1], mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2 + 1.9, len = Math.hypot(b.x - a.x, b.z - a.z)
    const span = new Group(); span.position.set(mx, 0, mz); span.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
    const d = sketchBox(len, 0.18, 0.5, { rand, red: true }); d.position.y = 1.15
    const pier = sketchBox(0.22, 1.15, 0.4, { rand }); pier.position.x = -len / 2 + 0.11
    span.add(d, pier); span.scale.y = 0.001; deck.add(span); arches.push(span)
  }
  const mid = set[Math.floor(count / 2)]
  return {
    update(p, t) {
      root.rotation.y = -0.35 + Math.sin(t * 0.15) * 0.08
      riseTowers(set, p)
      pocs.forEach((c, i) => c.scale.setScalar(Math.max(0.001, easeOut(clamp(p * 1.8 - 0.5 - i * 0.03)))))
      arches.forEach((s, i) => { s.scale.y = Math.max(0.001, easeOut(clamp(p * 2 - 0.9 - i * 0.03))) })
    },
    anchors: {
      poc: () => new Vector3(set[0].x + 0.4, 0.6, set[0].z + 1.1),
      aqueduct: () => new Vector3(mid.x, 1.3, mid.z + 1.9),
      base: () => new Vector3(set[0].x - 0.5, 0, set[0].z + 0.6),
    },
    lookY: 2,
  }
}
