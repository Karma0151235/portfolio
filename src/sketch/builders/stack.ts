import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeOut } from '../progress'

/** A leaning, swaying tower of `sheets` paper sheets ringed by `ring` small blocks. */
export const stack: Builder = (root, { sheets = 90, ring = 65 }, rand) => {
  const tower = new Group(); root.add(tower)
  let dx = 0, dz = 0
  const items = Array.from({ length: sheets }, (_, i) => {
    dx += (rand() - 0.42) * 0.11; dz += (rand() - 0.5) * 0.09
    const s = sketchBox(3, 0.07, 2.2, { rand })
    s.position.set(dx, i * 0.085, dz); s.rotation.y = (rand() - 0.5) * 0.35; s.visible = false; tower.add(s)
    return { s, y: i * 0.085 }
  })
  const topX = dx, topZ = dz
  const teams = Array.from({ length: ring }, (_, i) => {
    const a = (i / ring) * Math.PI * 2, r = 5.2 + (i % 3) * 0.55
    const c = sketchBox(0.32, 0.32, 0.32, { rand }); c.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); c.scale.setScalar(0.001); root.add(c)
    return { c, i }
  })
  let n = 0
  return {
    update(p, t) {
      root.rotation.y = 0.35 + t * 0.05
      n = Math.floor(clamp(p * 1.35) * sheets)
      items.forEach((o, i) => {
        o.s.visible = i < n
        if (o.s.visible) o.s.position.y = o.y + (1 - easeOut(clamp((p * 1.35 * sheets - i) / 6))) * 2.2
      })
      const sway = (n / sheets) ** 2
      tower.rotation.z = Math.sin(t * 1.4) * 0.035 * sway; tower.rotation.x = Math.cos(t * 1.1) * 0.02 * sway
      for (const o of teams) o.c.scale.setScalar(Math.max(0.001, easeOut(clamp(p * 1.6 - 0.5 - o.i * 0.006))))
    },
    anchors: {
      top: () => new Vector3(topX + 1.5, n * 0.085 + 0.1, topZ),
      ring: () => new Vector3(-5.6, 0.35, 0),
    },
  }
}
