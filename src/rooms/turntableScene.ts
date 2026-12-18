import {
  BufferGeometry, CanvasTexture, DirectionalLight, Group, HemisphereLight, Line, LineBasicMaterial, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, OrthographicCamera, PCFShadowMap, PlaneGeometry, Raycaster, Scene,
  ShadowMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, type Object3D,
} from 'three'
import { inkPass } from '@/sketch/inkPass'
import { stillness } from '@/sketch/still'
import { inkLive } from '@/theme/inkLive'
import type { LogoDef } from '@/logos'
import { lineMats } from '@/sketch/materials'
import { darkStroke, lightStroke } from '@/logos/darken'
import { INK } from '@/styles/tokens'
import type { Theme } from '@/ui/theme'
import { theme } from '@/ui/theme'
import { recolor, themeFollower, washed } from '@/sketch/theme3d'
import { release } from '@/sketch/release'
import { rng } from '@/sketch/rng'
import { sketchBox } from '@/sketch/sketchBox'
import { revealOnFirstFrame } from '@/sketch/reveal'

/** name: the firm, written on the colonnade's floor over the role (title) and date */
export type Pillar = { title: string; color: string; logos: LogoDef[]; date?: string; name?: string }
export type TurntableOpts = {
  host: HTMLElement
  labels: HTMLElement
  pillars: Pillar[]
  reduced: boolean
  /** ring: a turntable (Projects); row: a colonnade in date order, dates on the floor (Experience) */
  layout?: 'ring' | 'row'
  /** the pillar facing you changed; dir is the way the ring turned (1 = to the left) */
  onFront(i: number, dir: number): void
  /** the pillar under the pointer (-1 for none) */
  onHover(i: number): void
  /** a click on the pillar that already faces you */
  onOpen(i: number): void
}
export type Turntable = {
  /** members rise and are joined by a chord across the floor; everyone else sinks */
  select(members: number[] | null): void
  bringForward(i: number): void
  /** turn one place either way (keyboard) */
  step(dir: 1 | -1): void
  arrive(): void
  dispose(): void
}

const R = 8.6, W = 2.2, IDLE = 0.0022, LIFT = 1.2, SINK = 0.14, HOLD_MS = 4200
const HEIGHTS = [5.8, 5.0, 5.5, 4.7, 5.2, 4.9]
// the colonnade: broader pillars, taller, a nave either side of them
const ROW = { gap: 7.2, w: 3.4, d: 2.2, heights: [6.2, 7.0, 6.6, 6.4], nave: 3.2, az: -0.36, elev: 0.36, frustum: 17.5 }

/** A logo's outlines on a transparent canvas, in its brand colour (a gradient across it when it has several). */
/** the lit face a logo sits on in dark (graphite washed with its colour), which its outline has to stand out from */
const DARK_FACE = '#242A3C'
export function drawLogos(logos: LogoDef[], aw: number, ah: number, pen = 2.4, mode: Theme = 'light'): CanvasTexture {
  // in dark, lifted until it stands out from the face itself (7:1, not the page's 4:1), with a soft glow of its own colour
  const tone = (c: string) => (mode === 'dark' ? darkStroke(c, DARK_FACE, 7) : lightStroke(c)) // pale ones deepened in light
  const PX = 300, cw = Math.round(aw * PX), ch = Math.round(ah * PX)
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch
  const ctx = cv.getContext('2d')!
  const gap = 0.22 * PX, rowH = (ch - gap * (logos.length - 1)) / logos.length
  logos.forEach((l, k) => {
    const [, , w, h] = l.viewBox.split(' ').map(Number)
    const s = Math.min(cw * 0.92 / w, rowH * 0.92 / h)
    ctx.save()
    ctx.translate((cw - w * s) / 2, k * (rowH + gap) + (rowH - h * s) / 2)
    ctx.scale(s, s)
    let stroke: string | CanvasGradient = tone(l.colors[0])
    if (l.colors.length > 1 && !l.tones) {
      const g = ctx.createLinearGradient(0, 0, w, 0)
      l.colors.forEach((c, i) => g.addColorStop(i / (l.colors.length - 1), tone(c)))
      stroke = g
    }
    ctx.strokeStyle = stroke; ctx.lineWidth = pen / s; ctx.lineJoin = 'round'
    if (mode === 'dark') { ctx.shadowColor = tone(l.colors[0]) + '99'; ctx.shadowBlur = pen * 2.2 }
    l.paths.forEach((d, i) => {
      if (l.tones) { ctx.strokeStyle = tone(l.colors[l.tones[i]]); if (mode === 'dark') ctx.shadowColor = ctx.strokeStyle + '99' }
      ctx.stroke(new Path2D(d))
    })
    ctx.restore()
  })
  const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.anisotropy = 4
  return t
}

/** a line on the floor, drawn in by growing its draw range towards userData.t */
function floorLine(pts: [number, number][], mat: LineBasicMaterial): Line {
  const geo = new BufferGeometry().setFromPoints(pts.map(([x, z]) => new Vector3(x, 0.02, z)))
  geo.setDrawRange(0, 0)
  const l = new Line(geo, mat); l.userData = { n: pts.length, k: 0, t: 0 }
  return l
}
const stepLine = (l: Line, dt: number, rate = 5) => {
  const u = l.userData; u.k += (u.t - u.k) * (1 - Math.exp(-dt * rate))
  l.geometry.setDrawRange(0, Math.round(u.k * u.n))
}
const dense = (pts: [number, number][], n = 60): [number, number][] =>
  Array.from({ length: n + 1 }, (_, k) => [pts[0][0] + ((pts[1][0] - pts[0][0]) * k) / n, pts[0][1] + ((pts[1][1] - pts[0][1]) * k) / n])
const circle = (r: number, n = 160): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => [Math.sin((i / n) * Math.PI * 2) * r, Math.cos((i / n) * Math.PI * 2) * r])

type Spring = { x: number; v: number; t: number }
const spring = (s: Spring, k = 0.09, damp = 0.72) => { s.v += (s.t - s.x) * k; s.v *= damp; s.x += s.v }

/**
 * The Projects room as a turntable: one card pillar per project standing on two floor rings, turning slowly
 * like the home model. Drag to spin (a flick keeps its speed, then a spring settles a pillar facing you).
 */
/** the ring's size on screen in world units (its height, with the back pillars, and its width) and where its middle sits */
const RING_FIT = { h: 17.5, w: 27, c: 1.2 }

export function createTurntable(o: TurntableOpts): Turntable {
  const { host, labels, pillars, reduced } = o
  const row = o.layout === 'row'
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
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 200 })
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4; sun.shadow.bias = -0.0005
  scene.add(sun)
  const groundGeo = new PlaneGeometry(120, 120), groundMat = new ShadowMaterial({ opacity: 0.07 })
  const ground = new Mesh(groundGeo, groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground)

  const cam = new OrthographicCamera(-1, 1, 1, -1, -200, 400)
  const FRUSTUM = row ? ROW.frustum : 23, ELEV = row ? ROW.elev : 0.72, TY = 0 // high enough that the pillars at the sides of the ring stand clear of each other
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight, a = w / Math.max(1, h)
    renderer.setSize(w, h, false)
    if (row) {
      // the colonnade sits lower, leaving headroom for a chosen pillar to rise
      const f = FRUSTUM * Math.max(1, 1.15 / a), k = f * 0.02
      cam.left = (-f * a) / 2; cam.right = (f * a) / 2; cam.top = f / 2 - k; cam.bottom = -f / 2 - k
    } else {
      // the ring is fitted into the room left above the caption (measured, so a short window shrinks the ring instead of
      // running it into the title), with air under the filters; narrow screens are fitted by width instead
      const cap = host.querySelector<HTMLElement>('[aria-live]')
      const below = cap ? h - cap.offsetTop + 14 : 190, above = 26, room = Math.max(120, h - below - above)
      const upp = Math.max(RING_FIT.h / room, RING_FIT.w / w) // world units per pixel
      const top = (above + room / 2) * upp + RING_FIT.c
      cam.left = (-w * upp) / 2; cam.right = (w * upp) / 2; cam.top = top; cam.bottom = top - h * upp
    }
    cam.updateProjectionMatrix()
  }
  cam.position.set(0, Math.sin(ELEV) * 100 + TY, Math.cos(ELEV) * 100); cam.lookAt(0, TY, 0)
  const ro = new ResizeObserver(resize); ro.observe(host); resize()

  const disposables: { dispose(): void }[] = [renderer, groundGeo, groundMat]
  const N = pillars.length, slot = (Math.PI * 2) / N, rand = rng(11)
  const pivot = new Group(); scene.add(pivot)
  const ringMat = lineMats.inkSoft, chordMat = new LineBasicMaterial({ color: INK, transparent: true, opacity: 0.85 })
  disposables.push(chordMat)
  const xAt = (i: number) => (i - (pillars.length - 1) / 2) * ROW.gap, span = (pillars.length - 1) * ROW.gap / 2 + 6
  const rings = row
    ? [floorLine(dense([[-span, ROW.nave], [span, ROW.nave]]), ringMat), floorLine(dense([[-span, -ROW.nave], [span, -ROW.nave]]), ringMat)]
    : [floorLine(circle(R + 2), ringMat), floorLine(circle(R - 2), ringMat)]
  rings.forEach((r) => { pivot.add(r); disposables.push(r.geometry) })

  // the logo faces, repainted in the theme's colours when it changes
  const faces: { fm: MeshBasicMaterial; paint: (t: Theme) => CanvasTexture; maps: Partial<Record<Theme, CanvasTexture>> }[] = []
  const follow = themeFollower(scene, theme.get(), (t) => { for (const f of faces) { f.fm.map = (f.maps[t] ??= f.paint(t)) } })
  const items = pillars.map((p, i) => {
    const a = i * slot, h = row ? ROW.heights[i % ROW.heights.length] : HEIGHTS[i % HEIGHTS.length]
    const pw = row ? ROW.w : W, pd = row ? ROW.d : W
    const g = new Group(); pivot.add(g)
    if (row) g.position.set(xAt(i), 0, 0); else { g.position.set(Math.sin(a) * R, 0, Math.cos(a) * R); g.rotation.y = a }
    // the card takes a soft wash of its vertical's colour
    const mat = washed(new MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), p.color, 0.34)
    mat.emissive.copy(mat.color).multiplyScalar(0.22)
    const box = sketchBox(pw, h, pd, { rand, material: mat }); g.add(box)
    // the logo sits on the outward face, near the top, and rides up and down with it
    const n = Math.max(1, p.logos.length), aw = pw * (row ? 0.88 : 0.8), ah = Math.min(h - 1.2, row ? (n === 1 ? 2.8 : 1.4 * n) : n === 1 ? 1.5 : 0.8 * n + 0.22 * (n - 1))
    let face: Mesh | null = null
    if (p.logos.length) {
      // the colonnade's logos are its main feature: a heavier pen, so they read from across the room
      const pen = row ? 7 : 5.2, logos = p.logos
      const fm = new MeshBasicMaterial({ map: drawLogos(logos, aw, ah, pen, theme.get()), transparent: true, depthWrite: false, opacity: 0 })
      const fg = new PlaneGeometry(aw, ah)
      face = new Mesh(fg, fm); face.position.z = pd / 2 + 0.015; g.add(face)
      disposables.push(fm, fg)
      faces.push({ fm, paint: (t: Theme) => drawLogos(logos, aw, ah, pen, t), maps: { [theme.get()]: fm.map! } })
    }
    box.traverse((c: Object3D) => { const m = c as Mesh; if (m.geometry) disposables.push(m.geometry) })
    disposables.push(mat)
    const tick = row
      ? floorLine([[xAt(i), ROW.nave], [xAt(i), ROW.nave + 1.2]], ringMat)
      : floorLine([[Math.sin(a) * (R - 2), Math.cos(a) * (R - 2)], [Math.sin(a) * (R - 2.7), Math.cos(a) * (R - 2.7)]], ringMat)
    pivot.add(tick); disposables.push(tick.geometry)
    // the ring numbers its pillars above them; the colonnade writes each date on the floor in front
    // the colonnade's floor reads firm, role, dates, so each pillar says whose it is without a click
    const lbl = document.createElement('span')
    lbl.dataset.inkLive = '' // it moves with the ring: kept live through the dark-mode ink
    if (row && p.date) {
      for (const [tag, text] of [['b', p.name], ['em', p.title], ['i', p.date]] as const) {
        if (!text) continue
        const line = document.createElement(tag); line.textContent = text; lbl.appendChild(line)
      }
    } else lbl.textContent = String(i + 1).padStart(2, '0')
    labels.appendChild(lbl)
    return { h, ah, g, box, face, tick, lbl, sp: { x: 0, v: 0, t: 0 } as Spring, hov: { x: 0, v: 0, t: 0 } as Spring, member: true }
  })

  let members: number[] | null = null
  let chord: Line | null = null
  const setChord = (ids: number[] | null) => {
    if (chord) { pivot.remove(chord); chord.geometry.dispose(); chord = null }
    if (!ids?.length || ids.length === N) return
    let pts = ids.map((i) => [Math.sin(i * slot) * (R - 2), Math.cos(i * slot) * (R - 2)] as [number, number])
    // one member: a line from the centre out to it; two: a chord; more: a closed figure
    if (row) { const xs = ids.map(xAt); pts = ids.length === 1 ? [[xs[0], ROW.nave + 1.8], [xs[0], ROW.nave]] : [[Math.min(...xs), ROW.nave + 0.6], [Math.max(...xs), ROW.nave + 0.6]] }
    else if (ids.length === 1) pts.unshift([0, 0])
    else if (ids.length > 2) pts.push(pts[0])
    const dense: [number, number][] = []
    for (let k = 0; k < pts.length - 1; k++) for (let s = 0; s < 28; s++) dense.push([pts[k][0] + ((pts[k + 1][0] - pts[k][0]) * s) / 28, pts[k][1] + ((pts[k + 1][1] - pts[k][1]) * s) / 28])
    dense.push(pts[pts.length - 1])
    chord = floorLine(dense, chordMat); chord.userData.t = 1; pivot.add(chord)
    recolor(chord, theme.get()) // drawn after the scene was coloured: give it the theme's ink
    if (reduced) chord.userData.k = 1
  }
  const restHeight = (i: number) => (members === null ? 1 : members.includes(i) ? (row ? 1.05 : LIFT) : SINK)

  // the ring: idle spin, drag, a flick keeps its speed, a spring settles a pillar facing you, held a while
  let sel = Math.floor((N - 1) / 2) // the colonnade's chosen pillar
  let rot = 0, vel = reduced || row ? 0 : IDLE, mode: 'idle' | 'drag' | 'settle' | 'hold' = 'idle', target = 0, holdUntil = 0, lastRot = 0
  const nearest = (r: number) => -Math.round(-r / slot) * slot
  const bringForward = (i: number) => {
    if (row) { if (i !== sel && arrived) o.onFront(i, i > sel ? 1 : -1); sel = i; return }
    let t = -i * slot
    while (t - rot > Math.PI) t -= Math.PI * 2
    while (rot - t > Math.PI) t += Math.PI * 2
    target = t; mode = 'settle'
    if (reduced) { rot = t; vel = 0; mode = 'hold'; holdUntil = performance.now() + HOLD_MS }
  }
  const frontIndex = (r: number) => ((Math.round(-r / slot) % N) + N) % N

  const ray = new Raycaster(), ndc = new Vector2(-9, -9)
  let hover = -1, drag: { x: number; t: number; moved: number; v: number } | null = null
  const pointer = (e: PointerEvent) => { const r = host.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1) }
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('a,button')) return
    if (row) { pointer(e); if (hover >= 0) { if (hover === sel) o.onOpen(hover); else bringForward(hover) } return }
    pointer(e); drag = { x: e.clientX, t: performance.now(), moved: 0, v: 0 }
    host.setPointerCapture(e.pointerId); mode = 'drag'
  }
  const onMove = (e: PointerEvent) => {
    pointer(e)
    if (!drag) return
    const now = performance.now(), dx = e.clientX - drag.x, dt = Math.max(1, now - drag.t)
    const d = (dx / host.clientWidth) * Math.PI * 1.6
    rot += d; drag.v = (d / dt) * 16.7; drag.moved += Math.abs(dx); drag.x = e.clientX; drag.t = now
    if (drag.moved > 4) host.dataset.dragging = ''
  }
  const onUp = () => {
    if (!drag) return
    delete host.dataset.dragging
    if (drag.moved < 5) {
      if (hover >= 0 && hover === frontIndex(rot) && Math.abs(rot - nearest(rot)) < slot * 0.2) o.onOpen(hover)
      else if (hover >= 0) bringForward(hover)
      else { mode = 'settle'; target = nearest(rot) }
    } else {
      vel = drag.v
      // where the flick would coast to, rounded to the nearest place
      target = nearest(rot + vel / (1 - 0.94)); mode = 'settle'
      if (reduced) { rot = target; vel = 0; mode = 'hold'; holdUntil = performance.now() + HOLD_MS }
    }
    drag = null
  }
  const onLeave = () => { ndc.set(-9, -9) }
  host.addEventListener('pointerdown', onDown)
  host.addEventListener('pointermove', onMove)
  host.addEventListener('pointerup', onUp)
  host.addEventListener('pointercancel', onUp)
  host.addEventListener('pointerleave', onLeave)

  let visible = true
  const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting }); io.observe(host)

  const tmp = new Vector3()
  const toPx = (v: Vector3) => { tmp.copy(v).project(cam); return [((tmp.x + 1) / 2) * host.clientWidth, ((1 - tmp.y) / 2) * host.clientHeight] }
  let last = performance.now(), raf = 0, lastFront = -1, lastHover = -2
  const still = stillness()
  // the other theme's logo faces, painted while the browser is idle, so a switch never waits on them
  const warm = () => { if (!alive) return; const o: Theme = theme.get() === 'dark' ? 'light' : 'dark'; for (const c of faces) c.maps[o] ??= c.paint(o) }
  if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 3000 }); else setTimeout(warm, 1500)
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    if (!visible || document.hidden) { last = now; return }
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    if (row) {
      // the colonnade stands still; the view leans a little towards the pointer, so the row has depth
      rot += ((ROW.az + (ndc.x > -2 ? ndc.x * 0.1 : 0)) - rot) * (reduced ? 1 : 0.05)
    } else if (mode === 'idle') { vel += ((reduced ? 0 : IDLE) - vel) * 0.03; rot += vel }
    else if (mode === 'settle') {
      vel += (target - rot) * 0.018; vel *= 0.86; rot += vel
      if (Math.abs(target - rot) < 0.0008 && Math.abs(vel) < 0.0004) { rot = target; vel = 0; mode = 'hold'; holdUntil = now + HOLD_MS }
    } else if (mode === 'hold' && now > holdUntil) { mode = 'idle'; vel = 0 }
    pivot.rotation.y = rot

    ray.setFromCamera(ndc, cam)
    const hits = ray.intersectObjects(items.map((it) => it.box), true)
    hover = hits.length ? items.findIndex((it) => hits[0].object.parent === it.box) : -1
    if (hover !== lastHover) { lastHover = hover; o.onHover(hover) }
    host.style.cursor = row ? (hover >= 0 ? 'pointer' : 'default') : drag && drag.moved > 4 ? 'grabbing' : hover >= 0 ? 'pointer' : 'grab'

    let front = -1, best = -2
    items.forEach((it, i) => {
      const depth = row ? (i === sel ? 1 : 0) : Math.cos(i * slot + rot)
      if (it.member && depth > best) { best = depth; front = i }
      it.hov.t = i === hover ? 1 : 0
      if (reduced) { it.sp.x = it.sp.t; it.hov.x = it.hov.t } else { spring(it.sp); spring(it.hov) }
      const s = Math.max(0.001, it.sp.x * (1 + it.hov.x * 0.08))
      it.box.scale.y = s
      const top = it.h * s
      if (it.face) {
        it.face.position.y = top - 0.5 - it.ah / 2
        ;(it.face.material as MeshBasicMaterial).opacity = Math.max(0, Math.min(1, (s - 0.62) / 0.3))
        it.face.visible = s > 0.62
      }
      stepLine(it.tick, dt)
      if (row) tmp.set(0, 0, ROW.nave + 2); else tmp.set(0, top + 0.9, 0)
      it.g.localToWorld(tmp)
      const [x, y] = toPx(tmp)
      it.lbl.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${row ? '0' : '-100%'})`
      if (row) it.lbl.toggleAttribute('data-front', depth === 1)
      it.lbl.style.opacity = String(Math.max(0, Math.min(1, it.sp.x)) * (row ? (it.member ? 0.8 + depth * 0.2 : 0.25) : it.member ? 0.35 + (0.65 * (depth + 1)) / 2 : 0.15))
    })
    if (row) front = sel
    if (front >= 0 && front !== lastFront && arrived) { o.onFront(front, rot - lastRot >= 0 ? -1 : 1); lastFront = front }
    lastRot = rot
    rings.forEach((r) => stepLine(r, dt)); if (chord) stepLine(chord, dt, 3.5)
    // at rest, and no ink spreading over it: the picture is already on screen
    if (!inkLive() && still([rot, ndc.x, ndc.y, hover, sel, theme.get() === 'dark' ? 1 : 0, renderer.domElement.width, renderer.domElement.height, cam.zoom, ...items.flatMap((it) => [it.sp.x, it.hov.x]), ...[...items.map((it) => it.tick), ...rings, ...(chord ? [chord] : [])].map((l) => l.userData.k as number)])) return
    ink.draw(scene, cam, renderer.domElement, follow, now)
  }
  // compile the shaders off the main thread where the browser can (KHR_parallel_shader_compile), then start drawing,
  // so opening the room never locks the page while the GPU programs link
  let alive = true
  renderer.compileAsync(scene, cam).catch(() => {}).then(() => { if (alive) raf = requestAnimationFrame(frame) })

  const timers: number[] = []
  let arrived = false
  const api: Turntable = {
    select(ids) {
      members = ids
      items.forEach((it, i) => { it.member = !ids || ids.includes(i); if (it.sp.t > 0) it.sp.t = restHeight(i) })
      setChord(ids)
      if (ids?.length) bringForward(ids[0])
    },
    bringForward,
    step(dir) { if (row) { bringForward(Math.max(0, Math.min(N - 1, sel + dir))); return } bringForward((frontIndex(mode === 'settle' ? target : rot) + dir + N) % N) },
    arrive() {
      timers.forEach(clearTimeout); timers.length = 0
      arrived = false; timers.push(window.setTimeout(() => { arrived = true }, reduced ? 0 : 320))
      rings.forEach((r) => { r.userData.k = reduced ? 1 : 0; r.userData.t = 1 })
      const f = frontIndex(rot)
      items.forEach((it, i) => {
        it.sp.x = it.sp.v = 0; it.sp.t = 0; it.tick.userData.k = 0; it.tick.userData.t = 0
        const go = () => { it.sp.t = restHeight(i); it.tick.userData.t = 1; if (reduced) it.tick.userData.k = 1 }
        if (reduced) go(); else timers.push(window.setTimeout(go, 180 + (row ? i * 90 : ((i - f + N) % N) * 70)))
      })
    },
    dispose() {
      alive = false; cancelAnimationFrame(raf); timers.forEach(clearTimeout); ro.disconnect(); io.disconnect()
      faces.forEach((f) => { f.maps.light?.dispose(); f.maps.dark?.dispose() })
      host.removeEventListener('pointerdown', onDown); host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerup', onUp); host.removeEventListener('pointercancel', onUp); host.removeEventListener('pointerleave', onLeave)
      if (chord) chord.geometry.dispose()
      disposables.forEach((d) => d.dispose())
      ink.dispose(); release(scene, renderer) // lets go of the shared line materials, or every visit's renderer stays alive
      labels.replaceChildren()
      renderer.domElement.remove()
    },
  }
  return api
}
