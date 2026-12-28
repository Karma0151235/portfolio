import { BoxGeometry, BufferGeometry, EdgesGeometry, Group, type LineBasicMaterial, LineSegments, Mesh, type MeshLambertMaterial, Vector3 } from 'three'

/**
 * The treadwheel crane in the Lifting Yard: a wheel big enough to walk in, a leaning jib, and a stone on the rope,
 * in the model's card and ink. It only stands there; the yard under it is what opens.
 */
/** plan units: the back of the yard, clear of the door in its north wall */
export const CRANE_AT: [number, number] = [1.4, 71.8]

export function crane(card: MeshLambertMaterial, ink: (opacity: number) => LineBasicMaterial) {
  const g = new Group()
  g.position.set(CRANE_AT[0] - 50, 0, CRANE_AT[1] - 38)
  g.scale.setScalar(1.25)
  const line = ink(0.75)
  const add = (geo: BoxGeometry) => {
    const m = new Mesh(geo, card); m.castShadow = true
    g.add(m, new LineSegments(new EdgesGeometry(geo, 30), line))
  }
  const R = 2.6, HUB = 3.1
  // the wheel in single lines, two rims and the spokes of the near one: any solider and it blots at the plan's size
  const on = (a: number, z: number) => new Vector3(Math.cos(a) * R, HUB + Math.sin(a) * R, z), wheel: Vector3[] = [], N = 36
  for (const z of [-0.7, 0.7]) for (let i = 0; i < N; i++) wheel.push(on((i / N) * Math.PI * 2, z), on(((i + 1) / N) * Math.PI * 2, z))
  for (let i = 0; i < 3; i++) wheel.push(on((i * Math.PI) / 3, 0.7), on((i * Math.PI) / 3 + Math.PI, 0.7))
  g.add(new LineSegments(new BufferGeometry().setFromPoints(wheel), line))
  for (const z of [-1.2, 1.2]) { const post = new BoxGeometry(0.35, HUB + 0.4, 0.35); post.translate(0, (HUB + 0.4) / 2, z); add(post) }
  // the jib leans out over the yard, and the rope hangs from its end
  const [jx, jy] = [-4, 10], len = Math.hypot(jx, jy - HUB)
  const jib = new BoxGeometry(0.35, len, 0.35); jib.rotateZ(Math.atan2(-jx, jy - HUB)); jib.translate(jx / 2, (HUB + jy) / 2, 0); add(jib)
  const rope = new BoxGeometry(0.06, 4.4, 0.06); rope.translate(jx, jy - 2.2, 0); add(rope)
  const stone = new BoxGeometry(1.7, 1.1, 1.3); stone.translate(jx, jy - 4.9, 0); add(stone)
  return g
}
