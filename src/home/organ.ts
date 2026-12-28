import { BoxGeometry, type BufferGeometry, CylinderGeometry, EdgesGeometry, Group, type LineBasicMaterial, LineSegments, Mesh, type MeshLambertMaterial } from 'three'

/**
 * The organ in the Song School: a rank of pipes on a case against the east wall, tallest in the middle and well over
 * the walls, so the building reads as the one with the music from across the plan. In the model's card and ink.
 */
/** plan units: the middle of the rank, clear of the door in the north wall */
export const ORGAN_AT: [number, number] = [-4, 64.4]
export const PIPES = [7.6, 9.4, 11.4, 13.6, 11.4, 9.4, 7.6]

export function organ(card: MeshLambertMaterial, ink: (opacity: number) => LineBasicMaterial) {
  const g = new Group()
  g.position.set(ORGAN_AT[0] - 50, 0, ORGAN_AT[1] - 38)
  const line = ink(0.75)
  const add = (geo: BufferGeometry) => {
    const m = new Mesh(geo, card); m.castShadow = m.receiveShadow = true
    g.add(m, new LineSegments(new EdgesGeometry(geo, 50), line))
  }
  const box = new BoxGeometry(2, 2.6, 9.4); box.translate(0, 1.3, 0); add(box)
  // six-sided, so each pipe keeps the upright lines that make it a pipe at the plan's size
  PIPES.forEach((h, i) => { const p = new CylinderGeometry(0.52, 0.52, h, 6); p.translate(0, 2.6 + h / 2, (i - 3) * 1.26); add(p) })
  return g
}
