import { type Box3, type BufferGeometry, DirectionalLight, Group, HemisphereLight, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShadowMaterial, Vector3 } from 'three'
import type { FigureSpec, LabelSpec } from '@/content/types'
import { BUILDERS } from './builders'
import { rng } from './rng'

/** A figure's scene: light, a shadow floor and its drawing, built from the spec (loaded on demand with three.js). */
function makeScene() {
  const scene = new Scene()
  scene.add(new HemisphereLight(0xffffff, 0xf1eee6, 2.9))
  const sun = new DirectionalLight(0xffffff, 0.85)
  sun.position.set(-8, 16, 10); sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 0.5, far: 60 })
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5
  scene.add(sun)
  // in dark, a softer shadow than the home model's: a tall piece throws a long one, which at full depth reads as a black bar
  const shadow = new ShadowMaterial({ opacity: 0.08 }); shadow.userData.dark = 0.26
  const ground = new Mesh(new PlaneGeometry(80, 80), shadow)
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground)
  const root = new Group(); scene.add(root)
  return { scene, root, cam: new OrthographicCamera(-1, 1, 1, -1, -100, 200) }
}


export function buildFigure(spec: FigureSpec, seed: number) {
  const { scene, root, cam } = makeScene()
  const built = BUILDERS[spec.builder](root, spec.params, rng(seed))
  const v = new Vector3()
  const resolve = (l: LabelSpec) => (typeof l.anchor === 'string' ? (built.anchors[l.anchor]?.() ?? new Vector3()) : v.set(...l.anchor))
  const { extent, bands } = measure(spec, root, cam, built, resolve)
  return { scene, root, cam, built, resolve, extent, bands }
}

/**
 * How big the finished drawing is, seen from the figure's camera: sampled part-way and at the end of its build (some
 * pieces travel), so the stage can frame the whole of it. And each label's band: above the drawing if what it points
 * at is in the upper half, below if in the lower.
 */
function measure(spec: FigureSpec, root: Group, cam: OrthographicCamera, built: ReturnType<(typeof BUILDERS)[keyof typeof BUILDERS]>, resolve: (l: LabelSpec) => Vector3) {
  cam.position.set(18, 15, 18); cam.lookAt(0, built.lookY ?? 1.6, 0); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert()
  // each piece's own box, carried into the camera's view: tighter than one box round the lot, whose corners overhang
  const ext = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }, c = new Vector3()
  for (const p of [0.55, 0.8, 1]) {
    built.update(p, 0); root.updateMatrixWorld(true)
    root.traverseVisible((o) => {
      const geo = (o as Mesh).geometry as BufferGeometry | undefined
      if (!geo?.attributes?.position) return
      if (!geo.boundingBox) geo.computeBoundingBox()
      const b = geo.boundingBox as Box3
      if (b.isEmpty()) return
      for (let i = 0; i < 8; i++) {
        c.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse)
        ext.x0 = Math.min(ext.x0, c.x); ext.x1 = Math.max(ext.x1, c.x); ext.y0 = Math.min(ext.y0, c.y); ext.y1 = Math.max(ext.y1, c.y)
      }
    })
  }
  const mid = (ext.y0 + ext.y1) / 2
  const bands = spec.labels.map((l) => {
    if (l.band) return l.band
    const a = resolve(l).clone(); root.localToWorld(a); a.applyMatrix4(cam.matrixWorldInverse)
    return a.y > mid || (Math.abs(a.y - mid) < 0.05 * (ext.y1 - ext.y0) && (l.dy ?? 0) < 0) ? 'top' as const : 'bottom' as const
  })
  built.update(0, 0); root.updateMatrixWorld(true)
  return { extent: Number.isFinite(ext.x0) ? ext : undefined, bands }
}
