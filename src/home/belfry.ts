import { BoxGeometry, DoubleSide, MeshBasicMaterial, EdgesGeometry, ExtrudeGeometry, Group, LatheGeometry, type LineBasicMaterial, LineSegments, Mesh, type MeshLambertMaterial, Object3D, Shape, Vector2 } from 'three'

/**
 * The bell-cote by the west door: two card piers, a beam and a small gable, with a bell hung between them,
 * drawn in the model's card and ink. Tapping it rings the bell (see Model).
 */
/** plan units: out on the lawn west of the porch, north of the way in, standing on its own */
export const BELFRY_AT: [number, number] = [-12, 29]

const PIER_H = 8, SPAN = 2, BELL_TOP = 7.6

export function belfry(card: MeshLambertMaterial, ink: (opacity: number) => LineBasicMaterial) {
  const g = new Group()
  g.position.set(BELFRY_AT[0] - 50, 0, BELFRY_AT[1] - 38)
  const hits: Object3D[] = []
  const add = (geo: ConstructorParameters<typeof Mesh>[0] & object, mat = card, parent: Object3D = g) => {
    const m = new Mesh(geo, mat); m.castShadow = true; parent.add(m, new LineSegments(new EdgesGeometry(geo, 30), ink(0.75)))
    m.userData.bell = true; hits.push(m); return m
  }
  // piers either side (north and south), the beam across their tops, a gable over it
  for (const z of [-SPAN, SPAN]) { const b = new BoxGeometry(0.6, PIER_H, 0.6); b.translate(0, PIER_H / 2, z); add(b) }
  const beam = new BoxGeometry(0.7, 0.5, SPAN * 2 + 0.8); beam.translate(0, PIER_H + 0.25, 0); add(beam)
  const gable = new Shape(); gable.moveTo(-SPAN - 0.4, 0); gable.lineTo(SPAN + 0.4, 0); gable.lineTo(0, 1.5); gable.closePath()
  const gg = new ExtrudeGeometry(gable, { depth: 0.6, bevelEnabled: false }); gg.translate(0, 0, -0.3); gg.rotateY(Math.PI / 2); gg.translate(0, PIER_H + 0.5, 0); add(gg)
  // the bell: a lathed profile, crown to lip, hung from the beam; it swings about the beam's line
  const bell = new Group(); bell.position.set(0, BELL_TOP, 0); bell.scale.setScalar(1.35); g.add(bell)
  const profile = [[0.001, 0], [0.32, 0], [0.52, -0.25], [0.58, -0.7], [0.62, -1.2], [0.8, -1.7], [1.02, -2.0], [1.1, -2.15]].map(([r, y]) => new Vector2(r, y))
  const shell = card.clone(); shell.side = DoubleSide
  shell.userData = { dark: 0xd4dcf5 } // in dark the bell catches the light, so it reads against the night
  add(new LatheGeometry(profile, 28), shell, bell)
  // an invisible target around the whole cote, so a tap anywhere near it rings it
  const target = new BoxGeometry(5, 10, 5); target.translate(0, 5, 0)
  const t = new Mesh(target, new MeshBasicMaterial({ visible: false })); t.userData.bell = true; g.add(t); hits.push(t)
  return { group: g, bell, hits }
}

/** the bell's swing: a damped pendulum, struck by a tap; with reduced motion it swings a quarter as far */
export class Pendulum {
  angle = 0
  private vel = 0
  constructor(private reduced = false) {}
  strike() { this.vel += (this.reduced ? 0.25 : 1) * 1.2 * (this.angle >= 0 ? 1 : -1) }
  step(dt: number) {
    const acc = -9 * Math.sin(this.angle) - 1.5 * this.vel
    this.vel += acc * dt
    this.angle = Math.max(-0.8, Math.min(0.8, this.angle + this.vel * dt))
  }
}
