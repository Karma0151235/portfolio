import { Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeOut } from '../progress'
import { cone, cyl, person } from './parts'
import type { Group } from 'three'

/**
 * A stepped structure rising tier by tier; the top tier in vermilion.
 * `podium`: a three-step podium seen square on, the team (vermilion) standing in front of it, and beside it `cups`
 * small cups for awards won alongside.
 */
export const platform: Builder = (root, { tiers = 3, podium = false, cups = 0 }, rand) => {
  if (podium) return podiumScene(root, cups, rand)
  const parts = Array.from({ length: tiers }, (_, i) => {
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

function podiumScene(root: Group, cups: number, rand: () => number) {
  const steps = [[-2.6, 1.6], [0, 2.4], [2.6, 1.1]].map(([x, h]) => { const b = sketchBox(2.2, h, 2.2, { rand }); b.position.set(x, 0, 0); return b })
  const team = [-0.7, 0, 0.7].map((x) => { const g = person(rand, true, 1.15); g.position.set(x, 0, 2.4); return g })
  const awards = Array.from({ length: cups }, (_, i) => {
    const g = cyl(0.32, 0.5, rand, true)
    const bowl = cone(0.55, 0.7, rand, true); bowl.rotation.x = Math.PI; bowl.position.y = 1.2; g.add(bowl)
    g.position.set(4.6 + i * 1.3, 0, 1.4); return g
  })
  const all = [...steps, ...team, ...awards]
  all.forEach((g) => { g.scale.y = 0.001; root.add(g) })
  return {
    update(p: number, t: number) {
      root.rotation.y = Math.PI / 4 + Math.sin(t * 0.16) * 0.06
      all.forEach((g, i) => { g.scale.y = Math.max(0.001, easeOut(clamp(p * 1.8 - i * 0.09))) })
    },
    anchors: {
      top: () => new Vector3(0, 2.5, 0),
      team: () => new Vector3(0, 1.5, 2.4),
      cups: () => new Vector3(4.6 + (cups - 1) * 0.65, 1.3, 1.4),
    },
    lookY: 1.2,
  }
}
