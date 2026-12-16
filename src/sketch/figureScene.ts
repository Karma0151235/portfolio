import { DirectionalLight, Group, HemisphereLight, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShadowMaterial, Vector3 } from 'three'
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
  const ground = new Mesh(new PlaneGeometry(80, 80), new ShadowMaterial({ opacity: 0.08 }))
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground)
  const root = new Group(); scene.add(root)
  return { scene, root, cam: new OrthographicCamera(-1, 1, 1, -1, -100, 200) }
}


export function buildFigure(spec: FigureSpec, seed: number) {
  const { scene, root, cam } = makeScene()
  const built = BUILDERS[spec.builder](root, spec.params, rng(seed))
  const v = new Vector3()
  const resolve = (l: LabelSpec) => (typeof l.anchor === 'string' ? (built.anchors[l.anchor]?.() ?? new Vector3()) : v.set(...l.anchor))
  return { scene, root, cam, built, resolve }
}
