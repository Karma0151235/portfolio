import type { Material, Object3D } from 'three'

/**
 * For a scene that owns its renderer, when it closes. A renderer hooks itself onto every material it draws, and
 * the shared line materials live for the whole visit: without this each closed scene's renderer, its GPU context
 * with it, stays alive through those hooks. A material's dispose only frees what renderers hold for it; it stays
 * usable, and the next renderer to draw it sets it up again.
 */
export function release(root: Object3D, renderer: { dispose(): void; forceContextLoss(): void }) {
  const mats = new Set<Material>()
  root.traverse((o) => {
    const m = (o as Object3D & { material?: Material | Material[] }).material
    if (m) (Array.isArray(m) ? m : [m]).forEach((x) => mats.add(x))
  })
  mats.forEach((m) => m.dispose())
  renderer.dispose()
  renderer.forceContextLoss()
}
