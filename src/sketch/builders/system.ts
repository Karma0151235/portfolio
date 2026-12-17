import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import type { Architecture, ArchNode } from '@/content/types'
import { sketchBox } from '../sketchBox'
import { clamp } from '../progress'
import { beam, cone, cyl, riser, sway } from './parts'

/** Height of each kind of building, so anchors and conduits know where its roof is. Kept low, so a building in a front
 * row never stands up into the name of the one behind it. */
const HEIGHT: Record<ArchNode['kind'], number> = { source: 0.7, ui: 0.95, service: 1.2, store: 1.1, model: 1.8 }
/** the site's grid: columns run left to right across the screen in the order data flows, rows step toward the reader */
const SPAN = 16, ROW = 5

/**
 * A product's real system as one site, read left to right like a diagram: sources as paper stacks, services as blocks,
 * stores as drums, models as towers, interfaces as low slabs with a raised screen. Conduits with arrowheads say which
 * way data goes; a vermilion packet walks the request path once the site is built. Every building carries its name
 * (and its number in the key under the figure) as a tag, so nothing needs a leader line across the drawing.
 */
export const system: Builder = (root, arch: Architecture, rand) => {
  const cols = Math.max(1, ...arch.nodes.map((n) => n.col))
  const at = new Map<string, Vector3>()
  arch.nodes.forEach((n) => at.set(n.id, new Vector3(-SPAN / 2 + (n.col / cols) * SPAN, 0, (n.row ?? 0) * ROW)))

  const building = (n: ArchNode) => {
    const g = new Group(); g.position.copy(at.get(n.id)!)
    if (n.kind === 'source') for (let i = 0; i < 9; i++) { const s = sketchBox(1.3, 0.07, 1, { rand }); s.position.y = i * 0.08; s.rotation.y = (rand() - 0.5) * 0.35; g.add(s) }
    if (n.kind === 'service') g.add(sketchBox(1.5, HEIGHT.service, 1.3, { rand }))
    if (n.kind === 'store') { g.add(cyl(0.75, HEIGHT.store, rand)); const lid = cyl(0.75, 0.05, rand); lid.position.y = HEIGHT.store * 0.33; g.add(lid) }
    if (n.kind === 'model') { g.add(sketchBox(0.9, HEIGHT.model, 0.9, { rand })); const tip = cone(0.3, 0.5, rand); tip.position.y = HEIGHT.model; g.add(tip) }
    if (n.kind === 'ui') { g.add(sketchBox(1.9, 0.3, 1.3, { rand })); const screen = sketchBox(1.6, 0.65, 0.08, { rand }); screen.position.set(0, 0.3, -0.5); g.add(screen) }
    root.add(g); return g
  }
  const buildings = arch.nodes.map(building)
  const conduits = arch.edges.map(([a, b]) => {
    const A = at.get(a)!, B = at.get(b)!
    const g = beam([A.x, A.z], [B.x, B.z], rand, { y: 0.15, w: 0.16, h: 0.08 })
    // an arrowhead just short of the building it feeds, pointing at it
    const len = Math.hypot(B.x - A.x, B.z - A.z), head = new Group()
    const tip = cone(0.26, 0.6, rand); tip.rotation.z = -Math.PI / 2; head.add(tip)
    head.position.set(len / 2 - 1.15, 0.04, 0); g.add(head)
    root.add(g); return g
  })
  const path = arch.path.map((id) => at.get(id)!.clone().setY(0.5))
  const lens = path.slice(1).map((q, i) => q.distanceTo(path[i])), total = lens.reduce((s, x) => s + x, 0)
  const packet = sketchBox(0.38, 0.38, 0.38, { rand, red: true }); packet.visible = false; root.add(packet)
  const grow = riser([...buildings, ...conduits], 0, 0.75)

  return {
    update(p, t) {
      // turned square to the camera, so the flow runs straight across the screen; it barely sways, so the tags hold still
      sway(root, Math.PI / 4, t, 0.025); grow(p)
      const live = clamp((p - 0.75) / 0.15); packet.visible = live > 0; packet.scale.setScalar(Math.max(0.001, live))
      let d = ((t * 2.2) % (total + 3)) // a beat at the end before it starts again
      for (let i = 0; i < lens.length; i++) {
        if (d <= lens[i] || i === lens.length - 1) { packet.position.copy(path[i]).lerp(path[i + 1], Math.min(1, d / lens[i])); break }
        d -= lens[i]
      }
    },
    anchors: Object.fromEntries(arch.nodes.map((n) => [n.id, () => at.get(n.id)!.clone().setY(HEIGHT[n.kind] + (n.kind === 'model' ? 0.75 : n.kind === 'ui' ? 0.75 : 0.45))])),
    lookY: 0.6,
  }
}
