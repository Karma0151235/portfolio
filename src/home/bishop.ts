import { EdgesGeometry, Group, LatheGeometry, type LineBasicMaterial, LineSegments, Mesh, type MeshLambertMaterial, Vector2 } from 'three'

/** plan units: the middle of the Chess Parlour, clear of the door */
export const BISHOP_AT: [number, number] = [12.5, 66]

/** a chess bishop, turned in card, standing a little over the parlour's walls */
export function bishop(card: MeshLambertMaterial, ink: (opacity: number) => LineBasicMaterial) {
  const g = new Group()
  g.position.set(BISHOP_AT[0] - 50, 0, BISHOP_AT[1] - 38)
  const line = ink(0.75)
  const turned = (points: [number, number][]) => {
    const geo = new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), 14), m = new Mesh(geo, card)
    m.castShadow = true
    g.add(m, new LineSegments(new EdgesGeometry(geo, 32), line))
  }
  turned([[0, 0], [2.3, 0], [2.3, 0.9], [1.7, 1.3], [0.9, 5], [1.5, 5.3], [1.5, 5.8], [0.9, 6]])
  turned([[0.8, 6], [1.45, 7.2], [1.25, 8.2], [0.35, 9.6], [0.42, 9.9], [0, 10.3]])
  return g
}
