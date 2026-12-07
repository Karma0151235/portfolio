import { BufferGeometry, EdgesGeometry, Float32BufferAttribute, Vector3 } from 'three'

/**
 * Architect's-sketch edges: each crease edge overshoots its corners a little,
 * plus a faint second stroke jittered off the first.
 */
export function sketchEdges(geo: BufferGeometry, scale: number, rand: () => number): [BufferGeometry, BufferGeometry] {
  const e = new EdgesGeometry(geo, 25).attributes.position.array as ArrayLike<number>
  const main: number[] = [], second: number[] = []
  const p = new Vector3(), q = new Vector3(), d = new Vector3()
  for (let i = 0; i < e.length; i += 6) {
    p.set(e[i], e[i + 1], e[i + 2]); q.set(e[i + 3], e[i + 4], e[i + 5])
    d.subVectors(q, p); const len = d.length(); if (len < 1e-6) continue; d.normalize()
    const o1 = Math.min(len * 0.18, (0.05 + rand() * 0.14) * scale)
    const o2 = Math.min(len * 0.18, (0.05 + rand() * 0.14) * scale)
    main.push(p.x - d.x * o1, p.y - d.y * o1, p.z - d.z * o1, q.x + d.x * o2, q.y + d.y * o2, q.z + d.z * o2)
    const j = () => (rand() - 0.5) * 0.035 * scale
    second.push(p.x + j(), p.y + j(), p.z + j(), q.x + j(), q.y + j(), q.z + j())
  }
  const g1 = new BufferGeometry(); g1.setAttribute('position', new Float32BufferAttribute(main, 3))
  const g2 = new BufferGeometry(); g2.setAttribute('position', new Float32BufferAttribute(second, 3))
  return [g1, g2]
}
