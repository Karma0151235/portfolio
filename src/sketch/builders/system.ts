import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import type { Architecture, ArchNode } from '@/content/types'
import { sketchBox } from '../sketchBox'
import { clamp } from '../progress'
import { beam, cone, cyl, riser, sway } from './parts'

/** Height of each kind of building, so anchors and conduits know where its roof is. */
const HEIGHT: Record<ArchNode['kind'], number> = { source: 0.7, ui: 1.1, service: 1.6, store: 1.3, model: 2.6 }

/**
 * A product's real system as one site: sources as paper stacks, services as blocks, stores as drums,
 * models as towers, interfaces as low slabs with a raised screen. Conduits join them; a vermilion packet
 * walks the request path once the site is built.
 */
export const system: Builder = (root, arch: Architecture, rand) => {
  const cols = Math.max(1, ...arch.nodes.map((n) => n.col))
  const at = new Map<string, Vector3>()
  arch.nodes.forEach((n) => at.set(n.id, new Vector3(-7.5 + (n.col / cols) * 15, 0, (n.row ?? 0) * 2.6)))

  const building = (n: ArchNode) => {
    const g = new Group(); g.position.copy(at.get(n.id)!)
    if (n.kind === 'source') for (let i = 0; i < 9; i++) { const s = sketchBox(1.3, 0.07, 1, { rand }); s.position.y = i * 0.08; s.rotation.y = (rand() - 0.5) * 0.35; g.add(s) }
    if (n.kind === 'service') g.add(sketchBox(1.5, HEIGHT.service, 1.3, { rand }))
    if (n.kind === 'store') { g.add(cyl(0.75, HEIGHT.store, rand)); const lid = cyl(0.75, 0.05, rand); lid.position.y = HEIGHT.store * 0.33; g.add(lid) }
    if (n.kind === 'model') { g.add(sketchBox(0.9, HEIGHT.model, 0.9, { rand })); const tip = cone(0.3, 0.6, rand); tip.position.y = HEIGHT.model; g.add(tip) }
    if (n.kind === 'ui') { g.add(sketchBox(1.9, 0.35, 1.3, { rand })); const screen = sketchBox(1.6, 0.75, 0.08, { rand }); screen.position.set(0, 0.35, -0.5); g.add(screen) }
    root.add(g); return g
  }
  const buildings = arch.nodes.map(building)
  const conduits = arch.edges.map(([a, b]) => {
    const A = at.get(a)!, B = at.get(b)!
    const c = beam([A.x, A.z], [B.x, B.z], rand, { y: 0.15, w: 0.2, h: 0.1 }); root.add(c); return c
  })
  const path = arch.path.map((id) => at.get(id)!.clone().setY(0.55))
  const lens = path.slice(1).map((q, i) => q.distanceTo(path[i])), total = lens.reduce((s, x) => s + x, 0)
  const packet = sketchBox(0.38, 0.38, 0.38, { rand, red: true }); packet.visible = false; root.add(packet)
  const grow = riser([...buildings, ...conduits], 0, 0.75)

  return {
    update(p, t) {
      sway(root, -0.42, t, 0.06); grow(p)
      const live = clamp((p - 0.75) / 0.15); packet.visible = live > 0; packet.scale.setScalar(Math.max(0.001, live))
      let d = ((t * 2.2) % (total + 3)) // a beat at the end before it starts again
      for (let i = 0; i < lens.length; i++) {
        if (d <= lens[i] || i === lens.length - 1) { packet.position.copy(path[i]).lerp(path[i + 1], Math.min(1, d / lens[i])); break }
        d -= lens[i]
      }
    },
    anchors: Object.fromEntries(arch.nodes.map((n) => [n.id, () => at.get(n.id)!.clone().setY(HEIGHT[n.kind] + 0.15)])),
    lookY: 0.9,
  }
}
