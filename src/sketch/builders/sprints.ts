import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeInOut } from '../progress'
import { person, riser, sway } from './parts'

/**
 * Migration as sprints: the old way (left, low) and the platform (right), short stepping slabs between.
 * Teams cross one slab per sprint; nobody jumps the whole gap at once.
 */
export const sprints: Builder = (root, { steps = 5, teams = 6 }, rand) => {
  const old = new Group(); old.position.set(-7, 0, 0)
  for (let i = 0; i < 5; i++) { const b = sketchBox(0.7 + rand() * 0.6, 0.4 + rand() * 0.9, 0.7 + rand() * 0.5, { rand }); b.position.set((rand() - 0.5) * 2, 0, (rand() - 0.5) * 2); old.add(b) }
  const plat = new Group(); plat.position.set(7, 0, 0)
  const tiers = [3.2, 2.6, 2.0, 1.4].map((w, i) => { const tt = sketchBox(w, 0.45, w * 0.8, { rand, red: i === 3 }); tt.position.y = i * 0.45; plat.add(tt); return tt })
  const slabs = Array.from({ length: steps }, (_, i) => {
    const s = sketchBox(1.3, 0.25 + i * 0.32, 1.3, { rand }); s.position.set(-4.4 + i * (8.8 / (steps - 1)), 0, 0); root.add(s); return s
  })
  root.add(old, plat)
  const crew = Array.from({ length: teams }, (_, i) => { const g = person(rand, false, 0.7); g.userData.z = (i - (teams - 1) / 2) * 0.32; g.userData.lag = i * 0.6; root.add(g); return g })
  const grow = riser([old, ...slabs, plat], 0, 0.5)
  const at = (k: number) => k < 0 ? new Vector3(-7 + 0.8, 0.9, 0) : k >= steps ? new Vector3(7, 1.8, 0) : new Vector3(slabs[k].position.x, 0.25 + k * 0.32, 0)
  return {
    update(p, t) {
      sway(root, -0.35, t, 0.06); grow(p)
      void tiers
      crew.forEach((g) => {
        const s = clamp((p - 0.35) / 0.6) * (steps + 1) - g.userData.lag * 0.25, k = Math.floor(s), f = easeInOut(clamp((s - k) * 1.6))
        const a = at(k - 1), b = at(k), pos = a.lerp(b, f); pos.y += Math.sin(f * Math.PI) * 0.4
        g.position.set(pos.x, pos.y, g.userData.z); g.visible = p > 0.3
      })
    },
    anchors: { top: () => new Vector3(7, 1.9, 0), base: () => new Vector3(slabs[0].position.x, 0.3, 0.6), old: () => new Vector3(-7, 1, 0) },
    lookY: 1,
  }
}
