import { BoxGeometry, BufferGeometry, Group, LineSegments, Material, Mesh } from 'three'
import { cardMat, lineMats } from './materials'
import { sketchEdges } from './sketchEdges'

export type SketchOpts = { red?: boolean; material?: Material; rand: () => number; fade?: boolean }

/** Wraps any geometry as white card + sketched edges. Faded parts get their own materials. */
export function sketchMesh(geo: BufferGeometry, size: number, thin: boolean, { red, material, rand, fade }: SketchOpts): Group {
  const g = new Group()
  const mat = fade ? cardMat.clone() : (material ?? cardMat)
  if (fade) mat.transparent = true
  const m = new Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m)
  const [s1, s2] = sketchEdges(geo, Math.max(0.6, Math.min(1.4, size * 0.35)), rand)
  const main = thin ? lineMats.inkThin : red ? lineMats.red : lineMats.ink
  g.add(new LineSegments(s1, fade ? main.clone() : main))
  if (!thin) g.add(new LineSegments(s2, fade ? (red ? lineMats.redSoft : lineMats.inkSoft).clone() : red ? lineMats.redSoft : lineMats.inkSoft))
  g.userData.mesh = m
  return g
}

/** A box anchored at its base, drawn as card + sketch lines. */
export function sketchBox(w: number, h: number, d: number, opts: SketchOpts): Group {
  const geo = new BoxGeometry(w, h, d); geo.translate(0, h / 2, 0)
  return sketchMesh(geo, Math.max(w, h, d), Math.min(w, h, d) < 0.1, opts)
}

/** Set opacity on a faded sketch group (made with fade: true). */
export function setOpacity(g: Group, o: number) {
  g.children.forEach((c, i) => {
    const m = (c as Mesh).material as Material & { opacity: number }
    m.opacity = i === 0 ? o : o * (i === 1 ? 0.85 : 0.35)
  })
  g.visible = o > 0.01
}
