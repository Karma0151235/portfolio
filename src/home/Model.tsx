'use client'
import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  Color, CylinderGeometry, DirectionalLight, EdgesGeometry, ExtrudeGeometry, Group, HemisphereLight, LineBasicMaterial, LineSegments,
  Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, OrthographicCamera, PCFSoftShadowMap, PlaneGeometry, Raycaster, Scene,
  ShadowMaterial, ShapeGeometry, Vector2, Vector3, WebGLRenderer, type BufferGeometry,
} from 'three'
import { INK } from '@/styles/tokens'
import { sound } from '@/ui/sound'
import { CONTEXT_WALLS, columns, outlineShape, ROOMS, roomBBox, roomCenter, W, type Room, type RoomId } from './plan'
import type { Sky } from './sky'
import { useRoomFlight } from './useRoomFlight'
import styles from './home.module.css'

const FR = 120
const IDLE = 0.0022
const TILT: [number, number] = [0.32, 1.25]
const REST = { elev: 0.62, az: -0.62 }
const TONE = ['small', 'medium', 'large'] as const

type Spring = { x: number; v: number; t: number; k: number; d: number }
const spring = (x = 0, k = 0.14, d = 0.7): Spring => ({ x, v: 0, t: x, k, d })
/** ease-out: moving on the first frame after a click, then a soft landing */
const ease = (t: number) => 1 - Math.pow(1 - t, 4)
const flat = (g: BufferGeometry) => { g.rotateX(-Math.PI / 2); return g }

type Props = {
  reduced: boolean
  /** the sun over Kuala Lumpur, now (null before the page knows the time: plain daylight) */
  sky: Sky | null
  /** room we just came back from: start inside it and climb out */
  from: RoomId | null
  onFlying(on: boolean): void
  /** lets the plain nav links trigger the same flight */
  bindEnter(fn: (id: RoomId) => boolean): void
  /** the renderer couldn't start: show the flat plan instead */
  onFail(): void
}

/** the light for a sky: the sun's direction in the plan's frame (east +x, north -z), colours and levels */
const MOON = { alt: 0.8, az: 3.7 }
const C = {
  card: new Color(0xfdfdfe), cardNight: new Color(0xf1f3fa),
  ink: new Color(INK), inkNight: new Color(INK),
  sun: new Color(0xffffff), gold: new Color(0xffbd7a), moon: new Color(0xc6d2ff),
  sky: new Color(0xffffff), skyNight: new Color(0xe6ebfb), ground: new Color(0xdfe4f2), groundNight: new Color(0xd9dff2),
}
const dirOf = (alt: number, az: number, out: Vector3) => out.set(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt))
const DEFAULT_DIR = new Vector3(-60, 120, 70).normalize()

export default function Model({ reduced, sky, from, onFlying, bindEnter, onFail }: Props) {
  const skyRef = useRef(sky)
  useEffect(() => { skyRef.current = sky }, [sky])
  const host = useRef<HTMLDivElement>(null)
  const floorEl = useRef<HTMLDivElement>(null)
  const labels = useRef<(HTMLDivElement | null)[]>([])
  const router = useRouter()
  const flight = useRoomFlight()

  useEffect(() => {
    const el = host.current!, floor = floorEl.current!
    let renderer: WebGLRenderer
    try { renderer = new WebGLRenderer({ antialias: true, alpha: true }) } catch { onFail(); return }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap
    el.appendChild(renderer.domElement)

    const scene = new Scene()
    const cam = new OrthographicCamera(-1, 1, 1, -1, -500, 1000)
    const hemi = new HemisphereLight(0xffffff, 0xdfe4f2, 2.2); scene.add(hemi)
    const sun = new DirectionalLight(0xffffff, 1.6); sun.position.set(-60, 120, 70); sun.castShadow = true
    Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 400 })
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.bias = -0.0005
    const shade = new ShadowMaterial({ opacity: 0.07 })
    const ground = new Mesh(new PlaneGeometry(400, 400), shade)
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground)

    const pivot = new Group(); scene.add(pivot)
    // the sun belongs to the building's site, so it turns with the model: its shadows fall where they really would
    pivot.add(sun, sun.target)
    const narrow = () => el.clientWidth < 760
    const modelX = () => (narrow() ? 0 : 28)
    pivot.position.x = modelX()

    const cardMat = new MeshLambertMaterial({ color: 0xfdfdfe })
    const inks: LineBasicMaterial[] = []
    const lineMat = (o: number) => { const m = new LineBasicMaterial({ color: INK, transparent: true, opacity: o }); inks.push(m); return m }
    // the light now, eased towards the sky's (snapped on the first frame)
    const light = { day: 1, warm: 0, dir: DEFAULT_DIR.clone(), ready: false }
    const want = new Vector3(), moonDir = dirOf(MOON.alt, MOON.az, new Vector3()), tint = new Color()
    const relight = () => {
      const s = skyRef.current
      const day = s ? s.day : 1, warm = s ? s.warm : 0
      if (s) {
        // a sun low on the horizon would throw shadows off the page: hold it at least ~17 degrees up
        dirOf(Math.max(s.alt, 0.3), s.az, want).lerp(moonDir, 1 - day).normalize()
      } else want.copy(DEFAULT_DIR)
      const k = light.ready && !reduced ? 0.03 : 1
      light.ready = true
      light.day += (day - light.day) * k; light.warm += (warm - light.warm) * k; light.dir.lerp(want, k).normalize()
      const d = light.day
      sun.position.copy(light.dir).multiplyScalar(160)
      sun.intensity = 0.9 + 0.7 * d
      sun.color.copy(C.moon).lerp(tint.copy(C.sun).lerp(C.gold, light.warm), d)
      hemi.intensity = 1.7 + 0.5 * d
      hemi.color.copy(C.skyNight).lerp(C.sky, d); hemi.groundColor.copy(C.groundNight).lerp(C.ground, d)
      cardMat.color.copy(C.cardNight).lerp(C.card, d)
      tint.copy(C.inkNight).lerp(C.ink, d); for (const m of inks) m.color.copy(tint)
      shade.opacity = 0.14 - 0.04 * (1 - d) // crisp by day, softer by moonlight
    }

    // context: aisles, cloister, columns
    const ctx = new Group(); pivot.add(ctx)
    const ctxSp = spring(0)
    for (const w of CONTEXT_WALLS) {
      const sh = outlineShape(w); sh.holes.push(outlineShape(w, 0.6))
      const g = flat(new ExtrudeGeometry(sh, { depth: w.h, bevelEnabled: false }))
      const m = new Mesh(g, cardMat); m.castShadow = m.receiveShadow = true; ctx.add(m)
      ctx.add(new LineSegments(new EdgesGeometry(g, 30), lineMat(0.35)))
    }
    const colG = new CylinderGeometry(0.7, 0.7, 1, 12); colG.translate(0, 0.5, 0)
    const colE = new EdgesGeometry(colG, 40), colL = lineMat(0.25)
    for (const [x, y] of columns()) {
      const p = W(x, y)
      const m = new Mesh(colG, cardMat); m.scale.y = 10; m.position.set(p.x, 0, -p.y); m.castShadow = true; ctx.add(m)
      const e = new LineSegments(colE, colL); e.scale.y = 10; e.position.copy(m.position); ctx.add(e)
    }

    // rooms
    type Live = { r: Room; g: Group; sp: Spring; hov: Spring; edges: LineSegments; floor: Mesh }
    const pickables: Object3D[] = []
    const live: Live[] = ROOMS.map((r) => {
      const g = new Group(); pivot.add(g)
      const sh = outlineShape(r); sh.holes.push(outlineShape(r, 0.7))
      const wg = flat(new ExtrudeGeometry(sh, { depth: r.h, bevelEnabled: false, curveSegments: 24 }))
      const wall = new Mesh(wg, cardMat); wall.castShadow = wall.receiveShadow = true; g.add(wall)
      const edges = new LineSegments(new EdgesGeometry(wg, 30), lineMat(r.hidden ? 0.4 : 0.75)); g.add(edges)
      const floor = new Mesh(flat(new ShapeGeometry(outlineShape(r), 24)), new MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.03 }))
      floor.position.y = 0.06; pivot.add(floor)
      const L: Live = { r, g, sp: spring(0), hov: spring(0, 0.18, 0.62), edges, floor }
      wall.userData.live = floor.userData.live = L; pickables.push(wall, floor)
      g.scale.y = 0.001
      return L
    })
    ctx.scale.y = 0.001

    // camera
    const view = { elev: Math.PI / 2 - 0.001, az: 0, rot: 0, zoom: 1, tx: 0, tz: 0 }
    let rotVel = IDLE, elevT = REST.elev
    const placeCam = () => {
      const R = 300, e = view.elev
      cam.position.set(view.tx + Math.sin(view.az) * Math.cos(e) * R, Math.sin(e) * R, view.tz + Math.cos(view.az) * Math.cos(e) * R)
      cam.lookAt(view.tx, 0, view.tz); cam.zoom = view.zoom; cam.updateProjectionMatrix()
    }
    // the plan is ~100 units wide: in portrait, widen the frustum until the whole model fits across
    const fit = () => Math.max(1, 118 / (FR * (el.clientWidth / el.clientHeight)))
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight, a = w / h, f = FR * fit()
      renderer.setSize(w, h)
      cam.left = (-f * a) / 2; cam.right = (f * a) / 2; cam.top = f / 2; cam.bottom = -f / 2; cam.updateProjectionMatrix()
      if (mode === 'model' || mode === 'intro') pivot.position.x = modelX()
    }
    const ro = new ResizeObserver(resize)

    // tweens
    let tweenRaf = 0
    let settle: ((done: boolean) => void) | null = null
    /** resolves true when it finishes, false if a newer tween replaced it */
    const tween = (to: Partial<typeof view>, ms: number) => {
      const fromV = { ...view }, t0 = performance.now()
      cancelAnimationFrame(tweenRaf); settle?.(false)
      return new Promise<boolean>((res) => {
        settle = res
        const step = () => {
          const k = Math.min(1, (performance.now() - t0) / ms), e = ease(k)
          for (const key in to) (view as Record<string, number>)[key] = (fromV as Record<string, number>)[key] + ((to as Record<string, number>)[key] - (fromV as Record<string, number>)[key]) * e
          if (k < 1) tweenRaf = requestAnimationFrame(step); else { settle = null; res(true) }
        }
        step()
      })
    }
    const timers: ReturnType<typeof setTimeout>[] = []
    const later = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms))

    let mode: 'intro' | 'model' | 'flying' = 'intro'
    resize(); ro.observe(el)

    const framed = (L: Live) => {
      const c = roomCenter(L.r), [, , bw, bh] = roomBBox(L.r), a = el.clientWidth / el.clientHeight, f = FR * fit()
      return { rot: Math.round(view.rot / (Math.PI * 2)) * Math.PI * 2, elev: Math.PI / 2 - 0.001, az: 0, zoom: Math.min((f * a) / (bw * 1.08), f / (bh * 1.08)), tx: pivot.position.x + c.x, tz: -c.y }
    }
    const floorRect = (L: Live) => {
      const [a, b, w, h] = roomBBox(L.r)
      const pts = [[a, b], [a + w, b], [a, b + h], [a + w, b + h]].map(([x, y]) => {
        const p = W(x, y), v = new Vector3(p.x, L.r.h, -p.y); pivot.localToWorld(v); v.project(cam)
        return [((v.x + 1) / 2) * el.clientWidth, ((1 - v.y) / 2) * el.clientHeight]
      })
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
      return `inset(${Math.min(...ys)}px ${el.clientWidth - Math.max(...xs)}px ${el.clientHeight - Math.max(...ys)}px ${Math.min(...xs)}px round 2px)`
    }

    const enter = (id: RoomId) => {
      const L = live.find((x) => x.r.id === id)!
      if (!flight.start(id)) return false
      if (reduced) { router.push(L.r.href); return true }
      mode = 'flying'; onFlying(true); hover = null
      sound.roomTone(TONE[L.r.tone])
      router.prefetch(L.r.href)
      const c0 = roomCenter(L.r)
      for (const o of live) if (o !== L) later(() => { o.sp.t = 0 }, roomCenter(o.r).distanceTo(c0) * 2)
      later(() => { ctxSp.t = 0 }, 30)
      L.hov.t = 0.35
      void tween(framed(L), 420).then((done) => {
        if (!done) return
        floor.style.transition = 'none'; floor.style.visibility = 'visible'; floor.style.clipPath = floorRect(L)
        void floor.offsetHeight
        floor.style.transition = 'clip-path .26s var(--ease-page)'; floor.style.clipPath = 'inset(0px round 0px)'
        router.push(L.r.href) // render the room under the wipe, so it lands as the wipe ends
      })
      return true
    }
    bindEnter(enter)

    // intro, or climbing out of the room we came from
    const flown = () => flight.room.current !== null
    const rebuild = () => { if (flown()) return; ctxSp.t = 1; live.forEach((o, i) => later(() => { o.sp.t = 1 }, 40 + i * 45)) }
    const back = from ? live.find((x) => x.r.id === from) : undefined
    if (reduced) {
      Object.assign(view, REST); ctxSp.x = ctxSp.t = 1; live.forEach((o) => { o.sp.x = o.sp.t = 1 }); mode = 'model'
    } else if (back) {
      Object.assign(view, framed(back)); back.sp.x = back.sp.t = 1; mode = 'flying'; onFlying(true)
      placeCam()
      floor.style.visibility = 'visible'; floor.style.clipPath = 'inset(0px round 0px)'
      requestAnimationFrame(() => {
        floor.style.transition = 'clip-path .3s var(--ease-page)'; floor.style.clipPath = floorRect(back)
        later(() => { floor.style.visibility = 'hidden'; rebuild() }, 300)
        later(() => { if (!flown()) void tween({ ...REST, zoom: 1, tx: 0, tz: 0 }, 600).then((done) => { if (done && !flown()) { mode = 'model'; onFlying(false) } }) }, 150)
      })
    } else {
      later(() => { if (flown()) return; rebuild(); void tween(REST, 800).then((done) => { if (done && !flown()) mode = 'model' }) }, 20)
    }

    // input
    const ray = new Raycaster(), ndc = new Vector2(-9, -9)
    let hover: Live | null = null, down: { x: number; y: number; lx: number; ly: number } | null = null, dragging = false
    const setNdc = (e: PointerEvent) => { const r = el.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1) }
    const onDown = (e: PointerEvent) => {
      if (mode !== 'model') return
      setNdc(e); down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY }; dragging = false
      if (e.pointerType !== 'mouse') { ray.setFromCamera(ndc, cam); hover = (ray.intersectObjects(pickables, false)[0]?.object.userData.live as Live) ?? null }
      el.setPointerCapture(e.pointerId)
    }
    const onMove = (e: PointerEvent) => {
      setNdc(e)
      if (!down || mode !== 'model') return
      const dx = e.clientX - down.lx, dy = e.clientY - down.ly; down.lx = e.clientX; down.ly = e.clientY
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) { dragging = true; el.classList.add(styles.grabbing) }
      if (dragging) {
        rotVel = dx * 0.006; view.rot += rotVel
        const ne = view.elev + dy * 0.004
        view.elev = ne < TILT[0] || ne > TILT[1] ? view.elev + dy * 0.001 : ne // rubber band: quarter speed past the limits
      }
    }
    const onUp = () => {
      el.classList.remove(styles.grabbing)
      if (down && !dragging && hover && mode === 'model') enter(hover.r.id)
      down = null; dragging = false
      elevT = Math.min(TILT[1], Math.max(TILT[0], view.elev))
    }
    const onLeave = () => ndc.set(-9, -9)
    el.addEventListener('pointerdown', onDown); el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp); el.addEventListener('pointercancel', onUp); el.addEventListener('pointerleave', onLeave)

    // loop
    const tmp = new Vector3()
    let raf = 0
    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (document.hidden) return
      if (mode === 'model' && !dragging) {
        if (!reduced) { const idle = IDLE * (Math.sign(rotVel) || 1); rotVel += (idle - rotVel) * 0.035; view.rot += rotVel } // no pause: glide straight into the idle spin
        view.elev += (elevT - view.elev) * 0.12
      }
      pivot.rotation.y = view.rot
      if (mode === 'model' && !dragging && !down) { ray.setFromCamera(ndc, cam); hover = (ray.intersectObjects(pickables, false)[0]?.object.userData.live as Live) ?? null }
      el.classList.toggle(styles.hovering, !!hover && !dragging && mode === 'model')
      const springs = [ctxSp, ...live.flatMap((L) => [L.sp, L.hov])]
      for (const L of live) { if (mode === 'model') L.hov.t = L === hover ? 1 : 0; (L.floor.material as MeshBasicMaterial).opacity = 0.03 + Math.max(0, L.hov.x) * 0.1 }
      for (const s of springs) { s.v += (s.t - s.x) * s.k; s.v *= s.d; s.x += s.v }
      ctx.scale.y = Math.max(0.001, ctxSp.x)
      live.forEach((L, i) => {
        L.g.scale.y = Math.max(0.001, L.sp.x * (1 + L.hov.x * 0.18))
        const lbl = labels.current[i]; if (!lbl) return
        const c = roomCenter(L.r); tmp.set(c.x, L.r.h * L.g.scale.y + 3, -c.y); pivot.localToWorld(tmp); tmp.project(cam)
        lbl.style.transform = `translate(${((tmp.x + 1) / 2) * el.clientWidth}px, ${((1 - tmp.y) / 2) * el.clientHeight}px) translate(-50%, -100%)`
        lbl.style.opacity = String(mode === 'intro' ? 0 : L.r.hidden ? Math.max(0, Math.min(1, L.hov.x)) : 0.9)
      })
      relight(); placeCam(); renderer.render(scene, cam)
    }
    loop()

    return () => {
      cancelAnimationFrame(raf); cancelAnimationFrame(tweenRaf); timers.forEach(clearTimeout); ro.disconnect()
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp); el.removeEventListener('pointercancel', onUp); el.removeEventListener('pointerleave', onLeave)
      scene.traverse((o) => { (o as Mesh).geometry?.dispose?.() })
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
      flight.reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced])

  return (
    <>
      <div ref={host} className={styles.gl} aria-hidden="true" />
      {ROOMS.map((r, i) => (
        <div key={r.id} ref={(n) => { labels.current[i] = n }} className={styles.lbl} aria-hidden="true">
          <b>{r.label.toUpperCase()}</b>
        </div>
      ))}
      <div ref={floorEl} className={styles.floor} aria-hidden="true" />
    </>
  )
}
