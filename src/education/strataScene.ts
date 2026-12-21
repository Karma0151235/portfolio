import {
  DirectionalLight, Group, HemisphereLight, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, OrthographicCamera, PCFShadowMap, PlaneGeometry, Raycaster, Scene, ShadowMaterial, Vector2,
  WebGLRenderer, type Material, type Object3D,
} from 'three'
import { inkPass } from '@/sketch/inkPass'
import { stillness } from '@/sketch/still'
import { inkLive } from '@/theme/inkLive'
import type { LogoDef } from '@/logos'
import { drawLogos } from '@/rooms/turntableScene'
import { rng } from '@/sketch/rng'
import { sketchBox } from '@/sketch/sketchBox'
import { revealOnFirstFrame } from '@/sketch/reveal'
import { theme, type Theme } from '@/ui/theme'
import { themeFollower, washed } from '@/sketch/theme3d'

export type Layer = { color: string; thickness: number; logos: LogoDef[] }

/** how wide a crest's face is at a given height: its own proportions, a wordmark held to twice its height */
export const crestWidth = (logo: LogoDef, ah: number) => { const [, , w, h] = logo.viewBox.split(' ').map(Number); return ah * Math.min(2, w / h) }
export type StrataOpts = { host: HTMLElement; layers: Layer[]; reduced: boolean; onPick(i: number): void }
export type Strata = {
  /** members slide out a little and the rest fade back; null for all */
  select(ids: number[] | null): void
  /** this layer slides all the way out, like a drawer (-1 closes it) */
  open(i: number): void
  arrive(): void
  dispose(): void
}

type Spring = { x: number; v: number; t: number }
const spring = (s: Spring, k = 0.08, damp = 0.74) => { s.v += (s.t - s.x) * k; s.v *= damp; s.x += s.v }
const W = 9, D = 6, SCALE = 2.3, FRUSTUM = 16, ELEV = 0.42, AZ = -0.62
const OUT = 3.4, PEEK = 1.1, HOVER = 0.35

/**
 * Education as layers: each school a slab as thick as the time spent there, stacked earliest at the bottom, washed in
 * its field's colour with its crest on the front. A chip slides its members out a little; a click slides a layer all
 * the way out like a drawer, and the card beside it opens.
 */
export function createStrata(o: StrataOpts): Strata {
  const { host, layers, reduced } = o
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, stencil: true })
  const ink = inkPass(renderer)
  revealOnFirstFrame(renderer)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap
  renderer.domElement.setAttribute('aria-hidden', 'true')
  host.prepend(renderer.domElement)

  const scene = new Scene()
  scene.add(new HemisphereLight(0xffffff, 0xe6e9f4, 2.6))
  const sun = new DirectionalLight(0xffffff, 1.2); sun.position.set(-30, 60, 25); sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 200 })
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4; sun.shadow.bias = -0.0005
  scene.add(sun)
  const groundGeo = new PlaneGeometry(120, 120), groundMat = new ShadowMaterial({ opacity: 0.07 })
  const ground = new Mesh(groundGeo, groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground)
  const disposables: { dispose(): void }[] = [renderer, groundGeo, groundMat]

  const total = layers.reduce((a, l) => a + l.thickness * SCALE, 0)
  // the stack the frustum was set for: a taller one draws back to keep its foot in view
  const FITS = 3.45 * SCALE
  const cam = new OrthographicCamera(-1, 1, 1, -1, -200, 400)
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight, a = w / Math.max(1, h), f = FRUSTUM * Math.max(1, 1.1 / a) * Math.max(1, total / FITS)
    renderer.setSize(w, h, false)
    cam.left = (-f * a) / 2; cam.right = (f * a) / 2; cam.top = f / 2; cam.bottom = -f / 2; cam.updateProjectionMatrix()
  }
  cam.position.set(0, Math.sin(ELEV) * 100 + total / 2, Math.cos(ELEV) * 100); cam.lookAt(0, total / 2, 0)
  const ro = new ResizeObserver(resize); ro.observe(host); resize()

  const pivot = new Group(); pivot.rotation.y = AZ; scene.add(pivot)
  const rand = rng(5)
  let y = 0
  // the crests, repainted in the theme's colours when it changes
  const crests: { fm: MeshBasicMaterial; paint: (t: Theme) => ReturnType<typeof drawLogos>; maps: Partial<Record<Theme, ReturnType<typeof drawLogos>>> }[] = []
  const follow = themeFollower(scene, theme.get(), (t) => { for (const c of crests) { c.fm.map = (c.maps[t] ??= c.paint(t)) } })
  const slabs = layers.map((l) => {
    const h = l.thickness * SCALE, g = new Group(); g.position.y = y; pivot.add(g)
    const mat = washed(new MeshLambertMaterial({ transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), l.color, 0.3)
    mat.emissive.copy(mat.color).multiplyScalar(0.2)
    const box = sketchBox(W, h - 0.06, D, { rand, material: mat }); g.add(box)
    // the lines get their own materials, so a layer can fade back without touching the others
    const lines = box.children.slice(1).map((c) => { const ls = c as LineSegments; ls.material = (ls.material as LineBasicMaterial).clone(); (ls.material as Material).transparent = true; return ls })
    // each crest drawn on its own on the front face, side by side, as tall as the layer allows. Each face is cut to
    // its crest's own shape, so every layer's first crest starts on the same line, whatever its height or width
    const faces: Mesh[] = []
    const ah = Math.max(0.7, h * 0.78)
    let x = -W / 2 + 0.45
    l.logos.forEach((logo) => {
      const aw = crestWidth(logo, ah)
      const fm = new MeshBasicMaterial({ map: drawLogos([logo], aw, ah, 3.8, theme.get()), transparent: true, depthWrite: false }), fg = new PlaneGeometry(aw, ah)
      const face = new Mesh(fg, fm); face.position.set(x + aw / 2, h / 2, D / 2 + 0.015); g.add(face); faces.push(face)
      x += aw + 0.25
      disposables.push(fm, fg)
      crests.push({ fm, paint: (t: Theme) => drawLogos([logo], aw, ah, 3.8, t), maps: { [theme.get()]: fm.map! } })
    })
    box.traverse((c: Object3D) => { const m = c as Mesh; if (m.geometry) disposables.push(m.geometry) })
    lines.forEach((ls) => disposables.push(ls.material as Material)); disposables.push(mat)
    y += h
    return { g, box, mat, lines, faces, out: { x: 0, v: 0, t: 0 } as Spring, dim: { x: 1, v: 0, t: 1 } as Spring, rise: { x: 0, v: 0, t: 0 } as Spring, member: true }
  })

  let opened = -1, members: number[] | null = null
  const rest = (i: number) => (i === opened ? OUT : members && members.includes(i) ? PEEK : 0)
  const settle = () => slabs.forEach((s, i) => { s.member = !members || members.includes(i); s.out.t = rest(i); s.dim.t = s.member || i === opened ? 1 : 0.28 })

  const ray = new Raycaster(), ndc = new Vector2(-9, -9)
  let hover = -1
  const pointer = (e: PointerEvent) => { const r = host.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1) }
  const onMove = (e: PointerEvent) => pointer(e)
  const onDown = (e: PointerEvent) => { if (e.button !== 0) return; pointer(e); if (hover >= 0) o.onPick(hover) }
  const onLeave = () => ndc.set(-9, -9)
  host.addEventListener('pointermove', onMove); host.addEventListener('pointerdown', onDown); host.addEventListener('pointerleave', onLeave)

  let visible = true
  const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting }); io.observe(host)
  let raf = 0, alive = true
  const still = stillness()
  // the other theme's logo faces, painted while the browser is idle, so a switch never waits on them
  const warm = () => { if (!alive) return; const o: Theme = theme.get() === 'dark' ? 'light' : 'dark'; for (const c of crests) c.maps[o] ??= c.paint(o) }
  if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 3000 }); else setTimeout(warm, 1500)
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    if (!visible || document.hidden) return
    ray.setFromCamera(ndc, cam)
    const hits = ray.intersectObjects(slabs.map((s) => s.box), true)
    hover = hits.length ? slabs.findIndex((s) => hits[0].object.parent === s.box) : -1
    host.style.cursor = hover >= 0 ? 'pointer' : 'default'
    slabs.forEach((s, i) => {
      const lift = rest(i) + (i === hover && i !== opened ? HOVER : 0)
      s.out.t = lift
      if (reduced) { s.out.x = s.out.t; s.dim.x = s.dim.t; s.rise.x = s.rise.t } else { spring(s.out); spring(s.dim, 0.1, 0.7); spring(s.rise, 0.07, 0.76) }
      // a drawer: straight out towards you, a touch to the side, so its front face and crest come into the light
      s.g.position.z = s.out.x; s.g.position.x = s.out.x * 0.18
      s.g.scale.y = Math.max(0.001, s.rise.x); s.g.visible = s.rise.x > 0.002
      s.mat.opacity = 0.2 + 0.8 * s.dim.x
      s.lines.forEach((ls, k) => { (ls.material as Material & { opacity: number }).opacity = (k ? 0.35 : 0.9) * (0.25 + 0.75 * s.dim.x) })
      s.faces.forEach((f) => { (f.material as MeshBasicMaterial).opacity = 0.15 + 0.85 * s.dim.x })
    })
    // at rest, and no ink spreading over it: the picture is already on screen
    if (!inkLive() && still([ndc.x, ndc.y, theme.get() === 'dark' ? 1 : 0, renderer.domElement.width, renderer.domElement.height, cam.zoom, ...slabs.flatMap((s) => [s.out.x, s.dim.x, s.rise.x])])) return
    ink.draw(scene, cam, renderer.domElement, follow, now)
  }
  renderer.compileAsync(scene, cam).catch(() => {}).then(() => { if (alive) raf = requestAnimationFrame(frame) })

  const timers: number[] = []
  return {
    select(ids) { members = ids; settle() },
    open(i) { opened = i; settle() },
    arrive() {
      // the layers are laid down one on another, earliest first
      slabs.forEach((s, i) => { s.rise.x = s.rise.v = 0; s.rise.t = 0; const go = () => { s.rise.t = 1 }; if (reduced) { s.rise.t = s.rise.x = 1 } else timers.push(window.setTimeout(go, 120 + i * 110)) })
    },
    dispose() {
      alive = false; cancelAnimationFrame(raf); timers.forEach(clearTimeout); ro.disconnect(); io.disconnect()
      ink.dispose(); crests.forEach((c) => { c.maps.light?.dispose(); c.maps.dark?.dispose() })
      host.removeEventListener('pointermove', onMove); host.removeEventListener('pointerdown', onDown); host.removeEventListener('pointerleave', onLeave)
      disposables.forEach((d) => d.dispose())
      renderer.domElement.remove()
    },
  }
}
