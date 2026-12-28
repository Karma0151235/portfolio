import { BoxGeometry, BufferGeometry, EdgesGeometry, Group, type LineBasicMaterial, LineSegments, Mesh, type MeshLambertMaterial, Vector3 } from 'three'

/**
 * The masons' end of the Lifting Yard: a treadwheel crane with a stone on its rope, and a few cut blocks waiting on the
 * ground, in the model's card and ink. The crane stands well over the walls, so the yard reads from across the plan.
 */
/** plan units: the east end of the yard, clear of the door in its north wall */
export const CRANE_AT: [number, number] = [64, 84.5]

export function crane(card: MeshLambertMaterial, ink: (opacity: number) => LineBasicMaterial) {
  const g = new Group()
  g.position.set(CRANE_AT[0] - 50, 0, CRANE_AT[1] - 38)
  g.scale.setScalar(1.25)
  const line = ink(0.75)
  const add = (geo: BoxGeometry) => {
    const m = new Mesh(geo, card); m.castShadow = true
    g.add(m, new LineSegments(new EdgesGeometry(geo, 30), line))
  }
  const R = 2.5, HUB = 2.9
  // the wheel in single lines, two rims and a cross of spokes: any more and it blots at the plan's size
  const on = (a: number, z: number) => new Vector3(Math.cos(a) * R, HUB + Math.sin(a) * R, z), wheel: Vector3[] = [], N = 36
  for (const z of [-0.8, 0.8]) for (let i = 0; i < N; i++) wheel.push(on((i / N) * Math.PI * 2, z), on(((i + 1) / N) * Math.PI * 2, z))
  for (const a of [Math.PI / 4, (Math.PI * 3) / 4]) wheel.push(on(a, 0.8), on(a + Math.PI, 0.8))
  g.add(new LineSegments(new BufferGeometry().setFromPoints(wheel), line))
  // a mast through the wheel, and a jib from its head out over the yard
  const TOP = 11.5, OUT = -5, RISE = 1.6
  const mast = new BoxGeometry(0.6, TOP, 0.6); mast.translate(0, TOP / 2, 0); add(mast)
  const jib = new BoxGeometry(Math.hypot(OUT, RISE) + 0.6, 0.5, 0.5); jib.rotateZ(Math.atan2(-RISE, -OUT)); jib.translate(OUT / 2, TOP + RISE / 2 - 0.4, 0); add(jib)
  const rope = new BoxGeometry(0.06, 6.4, 0.06); rope.translate(OUT, TOP + RISE - 3.8, 0); add(rope)
  const block = (x: number, y: number, z: number, w = 2, d = 1.4) => { const b = new BoxGeometry(w, 1.2, d); b.translate(x, y + 0.6, z); add(b) }
  block(OUT, TOP + RISE - 8.2, 0)
  // cut and waiting: two on the ground, one across them
  block(-9.2, 0, 2.7); block(-6.9, 0, 2.7); block(-8.1, 1.2, 2.7)
  return g
}
