'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Box3,
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, DirectionalLight, EdgesGeometry, ExtrudeGeometry, Group, HemisphereLight, Line, LineBasicMaterial,
  LineDashedMaterial, LineLoop, LineSegments, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, OrthographicCamera, PCFShadowMap,
  Plane, PlaneGeometry, Raycaster, Scene, ShadowMaterial, ShapeGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { INK } from '@/styles/tokens'
import { sound } from '@/ui/sound'
import { CONTEXT_WALLS, columns, ROOMS, roomBBox, type Room, type RoomId } from './plan'
import { outlineShape, roomCenter, W, W as planPoint } from './planShapes'
import type { Sky } from './sky'
import { useRoomFlight } from './useRoomFlight'
import { BACK_SHRINK_MS, popTo, roomShapes, takeBack } from '@/pop/pop'
import { archedWalls } from './arches'
import { FIGURE_H, Walker, figureMesh, setPose } from './figures'
import { VisitorLabel } from './VisitorLabel'
import { BELFRY_AT, Pendulum, belfry } from './belfry'
import { bishop } from './bishop'
import { crane } from './crane'
import { siteCircle, siteReach } from './site'
import { BellCard, type BellStatus } from '@/bell/BellCard'
import { ringBell, sendNote } from '@/bell/client'
import type { Joint, Ragdoll } from './ragdoll'
import type { Visit } from '@/visits/visits'
import styles from './home.module.css'
import { revealOnFirstFrame } from '@/sketch/reveal'
import { theme, type Theme } from '@/ui/theme'
import { palette3d, recolor, shade as shadeIn } from '@/sketch/theme3d'
import { inkPass } from '@/sketch/inkPass'

const FR = 120
const IDLE = 0.0022
const TILT: [number, number] = [0.32, 1.25]
const REST = { elev: 0.62, az: -0.62 }
const TONE = ['small', 'medium', 'large'] as const
/** a room's note when the pointer comes onto it: the scale rises from the west door to the east end */
const middle = (r: Room) => (r.oct ? r.oct[0] : r.rect![0] + r.rect![2] / 2)
const stepOf = (r: Room) => ROOMS.filter((o) => !o.hidden && middle(o) < middle(r)).length

type Spring = { x: number; v: number; t: number; k: number; d: number }
const spring = (x = 0, k = 0.14, d = 0.7): Spring => ({ x, v: 0, t: x, k, d })
/** ease-out: moving on the first frame after a click, then a soft landing */
const ease = (t: number) => 1 - Math.pow(1 - t, 4)
/** lifting off: slow out of the room, slow into the rest pose */
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const smooth = (a: number, b: number, t: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k) }
const flat = (g: BufferGeometry) => { g.rotateX(-Math.PI / 2); return g }

type Props = {
  reduced: boolean
  /** the sun over Kuala Lumpur, now (null before the page knows the time: plain daylight) */
  sky: Sky | null
  /** rooms the verger is pointing at: lifted as if hovered */
  lit: { readonly current: RoomId[] }
  /** room we just came back from: start inside it and climb out */
  from: RoomId | null
  onFlying(on: boolean): void
  /** the model has its first frame up (and has taken over the paper, when climbing out of a room) */
  onReady?(): void
  /** lets the plain nav links trigger the same flight */
  bindEnter(fn: (id: RoomId) => boolean): void
  /** the renderer couldn't start: show the flat plan instead */
  onFail(): void
  /** recent visits: each walks the plan as a figure, retracing its route */
  visitors: Visit[]
}

/** the light for a sky: the sun's direction in the plan's frame (east +x, north -z), colours and levels */
const C = {
  card: new Color(0xf8f7f3), cardNight: new Color(0xf1f3fa),
  sun: new Color(0xffffff), gold: new Color(0xffbd7a),
  sky: new Color(0xffffff), skyNight: new Color(0xe6ebfb), ground: new Color(0xdfe4f2), groundNight: new Color(0xd9dff2),
}
const dirOf = (alt: number, az: number, out: Vector3) => out.set(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt))
const DEFAULT_DIR = new Vector3(-60, 120, 70).normalize()
/** the sun-path drawing: the dome the sun's arc is drawn on, and the compass ring round everything on the site */
const SITE = siteCircle()
const DOME = SITE.r
const LABELLED = new Map([[6, '6 am'], [9, '9 am'], [12, 'noon'], [15, '3 pm'], [18, '6 pm']])

/** the hour in Kuala Lumpur the sky was taken at, from its clock ('9:05 am' → 9.08) */
const hourNow = (s: Sky) => {
  const m = /^(\d+):(\d+)\s*(am|pm)$/.exec(s.clock)
  if (!m) return -9
  return (+m[1] % 12) + (m[3] === 'pm' ? 12 : 0) + +m[2] / 60
}

export default function Model({ reduced, sky, from, lit, onFlying, onReady, bindEnter, onFail, visitors }: Props) {
  const visitorsRef = useRef(visitors)
  useEffect(() => { visitorsRef.current = visitors }, [visitors])
  const labelEl = useRef<HTMLDivElement>(null)
  const [label, setLabel] = useState<{ visit: Visit | null; now: number }>({ visit: null, now: 0 })
  const bellEl = useRef<HTMLDivElement>(null)
  const [bell, setBell] = useState<BellStatus | null>(null)
  const closeBell = useCallback(() => setBell(null), [])
  const skyRef = useRef(sky)
  useEffect(() => { skyRef.current = sky }, [sky])
  const host = useRef<HTMLDivElement>(null)
  const floorEl = useRef<HTMLDivElement>(null)
  const labels = useRef<(HTMLDivElement | null)[]>([])
  const hourEls = useRef<(HTMLDivElement | null)[]>([])
  const sunEl = useRef<HTMLDivElement>(null)
  const northEl = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const flight = useRoomFlight()

  useEffect(() => {
    const el = host.current!, floor = floorEl.current!
    let renderer: WebGLRenderer
    try { renderer = new WebGLRenderer({ antialias: true, alpha: true, stencil: true }) } catch { onFail(); return }
    const ink = inkPass(renderer)
    revealOnFirstFrame(renderer)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap
    el.appendChild(renderer.domElement)

    const scene = new Scene()
    const cam = new OrthographicCamera(-1, 1, 1, -1, -500, 1000)
    const hemi = new HemisphereLight(0xffffff, 0xdfe4f2, 2.2); scene.add(hemi)
    const sun = new DirectionalLight(0xffffff, 1.6); sun.position.set(-60, 120, 70); sun.castShadow = true
    Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 400 })
    const small = el.clientWidth < 760 // phones: a quarter of the shadow map, which is plenty at their size
    sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); sun.shadow.radius = 4; sun.shadow.bias = -0.0005
    const shade = new ShadowMaterial({ opacity: 0.07 })
    const ground = new Mesh(new PlaneGeometry(400, 400), shade)
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground)

    const pivot = new Group(); scene.add(pivot)
    // the sun belongs to the building's site, so it turns with the model: its shadows fall where they really would
    pivot.add(sun, sun.target)
    const narrow = () => el.clientWidth < 760
    const modelX = () => (narrow() ? 0 : 28)
    pivot.position.x = modelX()

    const cardMat = new MeshLambertMaterial({ color: 0xf8f7f3 })
    const lineMat = (o: number) => { return new LineBasicMaterial({ color: INK, transparent: true, opacity: o }) }
    // the light now, eased towards the sky's (snapped on the first frame)
    const light = { day: 1, warm: 0, dir: DEFAULT_DIR.clone(), ready: false }
    const want = new Vector3(), fill = dirOf(1.1, 3.9, new Vector3()) // after dark: a soft light from high up, casting nothing
    const relight = () => {
      const s = skyRef.current
      const day = s ? s.day : 1, warm = s ? s.warm : 0
      // the shadows fall away from the drawn sun; a sun low on the horizon would throw them off the page, so for the
      // shadow it is held at least ~17 degrees up (the drawn sun stays where it really is)
      if (s) dirOf(Math.max(s.alt, 0.3), s.az, want).lerp(fill, 1 - day).normalize()
      else want.copy(DEFAULT_DIR)
      const k = light.ready && !reduced ? 0.03 : 1
      light.ready = true
      light.day += (day - light.day) * k; light.warm += (warm - light.warm) * k; light.dir.lerp(want, k).normalize()
      if (s && s.path !== drawnPath) drawPath(s.path)
    }
    /** the lights for theme t, at the light as it stands (eased by relight) */
    const lightUp = (t: Theme) => {
      const d = light.day
      sun.position.copy(light.dir).multiplyScalar(160)
      sun.intensity = 0.9 + 0.7 * d
      sun.color.copy(C.sun).lerp(C.gold, light.warm)
      hemi.intensity = 2.5 - 0.3 * d
      hemi.color.copy(C.skyNight).lerp(C.sky, d); hemi.groundColor.copy(C.groundNight).lerp(C.ground, d)
      cardMat.color.copy(C.cardNight).lerp(C.card, d)
      shade.opacity = 0.15 * d // no sun, no shadows
      if (t === 'dark') {
        // dark: graphite card under dimmed lights; the sky still moves the sun and its shadows, but not the colours
        const p = palette3d('dark')
        // brighter than the rooms' drawings: here the walls are big, and any darker they fall below the paper to near-black
        sun.intensity *= 0.62; hemi.intensity *= 0.62
        hemi.color.copy(C.sky); hemi.groundColor.set(p.hemiGround); sun.color.copy(C.sun)
        cardMat.color.set(p.card)
        shade.opacity = shadeIn(0.07, 'dark') * Math.max(0.35, d)
      }
    }

    // the sun study, drawn: today's arc of the sun over the site, hour by hour, a compass ring with north marked, and a
    // ray from the sun to the building. It turns with the model, so the shadows always fall away from the drawn sun.
    const study = new Group(); study.position.set(SITE.x - 50, 0, SITE.y - 38); pivot.add(study)
    const arcMat = new LineDashedMaterial({ color: INK, transparent: true, opacity: 0.55, dashSize: 1.4, gapSize: 1 })
    const arc = new Line(new BufferGeometry(), arcMat); study.add(arc)
    const ringMat = lineMat(0.22)
    const ringPts = Array.from({ length: 96 }, (_, i) => new Vector3(Math.sin((i / 96) * Math.PI * 2) * DOME, 0.05, -Math.cos((i / 96) * Math.PI * 2) * DOME))
    study.add(new LineLoop(new BufferGeometry().setFromPoints(ringPts), ringMat))
    const ticks: Vector3[] = []
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, r0 = i === 0 ? DOME - 6 : i % 4 ? DOME - 1.2 : DOME - 3
      ticks.push(new Vector3(Math.sin(a) * r0, 0.05, -Math.cos(a) * r0), new Vector3(Math.sin(a) * DOME, 0.05, -Math.cos(a) * DOME))
    }
    study.add(new LineSegments(new BufferGeometry().setFromPoints(ticks), lineMat(0.4)))
    const rayMat = new LineDashedMaterial({ color: INK, transparent: true, opacity: 0.35, dashSize: 0.8, gapSize: 1.2 })
    const sunRay = new Line(new BufferGeometry().setFromPoints([new Vector3(), new Vector3(50 - SITE.x, 0, 38 - SITE.y)]), rayMat) // to the building's middle; study.add(sunRay)
    const sunPos = new Vector3(), hourPos: (Vector3 | null)[] = Array(24).fill(null)
    let drawnPath: Sky['path'] | null = null
    const drawPath = (path: Sky['path']) => {
      drawnPath = path; hourPos.fill(null)
      const pts = path.map((p) => { const v = dirOf(p.alt, p.az, new Vector3()).multiplyScalar(DOME); if (p.hour !== undefined) hourPos[p.hour] = v; return v })
      arc.geometry.dispose(); arc.geometry = new BufferGeometry().setFromPoints(pts); arc.computeLineDistances()
    }
    const north = new Vector3(0, 0.05, -DOME - 4)

    // context: aisles, cloister, columns
    const ctx = new Group(); pivot.add(ctx)
    const ctxSp = spring(0)
    for (const w of CONTEXT_WALLS) {
      const sh = outlineShape(w); sh.holes.push(outlineShape(w, 0.6))
      // where a route passes through, the wall has arched doorways in it
      const g = archedWalls(w.rect, 0.6, w.h) ?? flat(new ExtrudeGeometry(sh, { depth: w.h, bevelEnabled: false }))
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
    // the bell-cote by the west door: tap the bell to ring it
    const cote = belfry(cardMat, lineMat); ctx.add(cote.group)
    const crn = crane(cardMat, lineMat); ctx.add(crn)
    const mitre = bishop(cardMat, lineMat); ctx.add(mitre)
    const swing = new Pendulum(reduced)
    // ?film: the tour capture is told where the bell stands on screen, so its cursor can ring it
    const film = new URLSearchParams(window.location.search).has('film'), bellAt = new Vector3()

    // rooms
    type Live = { r: Room; g: Group; sp: Spring; hov: Spring; edges: LineSegments; floor: Mesh }
    const pickables: Object3D[] = []
    const live: Live[] = ROOMS.map((r) => {
      const g = new Group(); pivot.add(g)
      const sh = outlineShape(r); sh.holes.push(outlineShape(r, 0.7))
      const wg = (r.rect && archedWalls(r.rect, 0.7, r.h, r.apse)) || flat(new ExtrudeGeometry(sh, { depth: r.h, bevelEnabled: false, curveSegments: 24 }))
      const wall = new Mesh(wg, cardMat); wall.castShadow = wall.receiveShadow = true; g.add(wall)
      const edges = new LineSegments(new EdgesGeometry(wg, 30), lineMat(r.hidden ? 0.4 : 0.75)); g.add(edges)
      const floor = new Mesh(flat(new ShapeGeometry(outlineShape(r), 24)), new MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.03 }))
      floor.position.y = 0.06; pivot.add(floor)
      const L: Live = { r, g, sp: spring(0), hov: spring(0, 0.18, 0.62), edges, floor }
      wall.userData.live = floor.userData.live = L; pickables.push(wall, floor)
      g.scale.y = 0.001
      return L
    })
    // pressing the crane or the chess bishop opens the room it stands in, not whatever is behind it: a box round each is
    // what the pointer finds
    for (const [lift, id] of [[crn, 'liftingyard'], [mitre, 'chess']] as const) {
      const b = new Box3().setFromObject(lift), s = b.getSize(new Vector3()).divide(lift.scale), hit = new Mesh(new BoxGeometry(s.x, s.y, s.z), new MeshBasicMaterial({ visible: false }))
      b.getCenter(hit.position).sub(lift.position).divide(lift.scale); hit.userData.live = live.find((L) => L.r.id === id); lift.add(hit); pickables.push(hit)
    }
    ctx.scale.y = 0.001

    // visitors: scale figures re-walking real visits. An invisible box each is what the pointer finds.
    type Fig = { w: Walker; g: Group; hit: Mesh; visit: Visit }
    let figs: Fig[] = [], figsFor: Visit[] | null = null
    const hitG = new BoxGeometry(2.4, FIGURE_H + 0.4, 2.4); hitG.translate(0, (FIGURE_H + 0.4) / 2, 0)
    const hitM = new MeshBasicMaterial({ visible: false })
    const syncFigs = () => {
      if (visitorsRef.current === figsFor) return
      figsFor = visitorsRef.current
      for (const f of figs) pivot.remove(f.g, f.hit)
      figs = figsFor.slice(0, 6).map((visit) => {
        const f: Fig = { w: new Walker(visit, Math.random, { still: reduced }), g: figureMesh(), hit: new Mesh(hitG, hitM), visit }
        f.hit.userData.fig = f; pivot.add(f.g, f.hit)
        recolor(f.g, theme.get()) // they arrive after the scene was coloured
        return f
      })
    }
    let figHover: Fig | null = null, pinned: Fig | null = null, shownFig: Fig | null = null, lastT = performance.now()

    // camera
    // lift: how far the phone layout's fit (below) applies; 1 resting on the plan, 0 framed over a room
    const view = { elev: Math.PI / 2 - 0.001, az: 0, rot: 0, zoom: 1, tx: 0, tz: 0, lift: 1 }
    let rotVel = IDLE, elevT = REST.elev
    // the sizes each frame needs, kept as they change: read from the page mid-frame, after the labels have been moved, each
    // would make the browser lay the page out again
    const size = { w: el.clientWidth, h: el.clientHeight }, tagSize = ROOMS.map(() => ({ w: 0, h: 0 }))
    const placeCam = () => {
      const R = 300, e = view.elev
      cam.position.set(view.tx + Math.sin(view.az) * Math.cos(e) * R, Math.sin(e) * R, view.tz + Math.cos(view.az) * Math.cos(e) * R)
      cam.lookAt(view.tx, 0, view.tz); cam.zoom = view.zoom
      const { w, h } = size, l = view.lift
      const k = 1 + (clear.k - 1) * l, cy = h / 2 + (clear.cy - h / 2) * l
      // shrink by k about the screen's middle, then move the middle down to cy (in pixels, whatever the zoom)
      if (Math.abs(k - 1) < 1e-3 && Math.abs(cy - h / 2) < 0.5) cam.clearViewOffset()
      else cam.setViewOffset(w, h, w / 2 - w / (2 * k), h / 2 - cy / k, w / k, h / k)
      cam.updateProjectionMatrix()
    }
    /**
     * Phones: the copy and its buttons sit over the top of the screen and the verger's box near the bottom, so the
     * model is shrunk (never below 40%) and moved into the gap between them instead of drawn under them.
     * Elsewhere the model sits beside the copy and this stays at rest.
     */
    const clear = { k: 1, cy: 0, top: -Infinity }
    // the model's height on screen at full size, its labels and sun path included, per pixel of width; those sit above
    // the model, so what you see is centred a little above the model's own middle (LEAN, also per pixel of width)
    const NEED = 0.82, LEAN = 0.09
    const measureClear = () => {
      const w = el.clientWidth, h = el.clientHeight, r = el.getBoundingClientRect()
      clear.k = 1; clear.cy = h / 2; clear.top = -Infinity
      if (!narrow()) return
      const top = document.querySelector('[data-clear=top]')?.getBoundingClientRect()
      const bottom = document.querySelector('[data-clear=bottom]')?.getBoundingClientRect()
      if (!top || !bottom || !bottom.height) return
      const t = top.bottom - r.top + 22, b = bottom.top - r.top - 10
      if (b - t < 60) return
      clear.k = Math.min(1, Math.max(0.4, (b - t) / (w * NEED))) // short phones (an iPhone SE) need it at 0.4
      clear.cy = (t + b) / 2 + LEAN * w * clear.k
      clear.top = t - 12
    }
    // in portrait, widen the frustum until everything on the site, the bell included, fits across however the model turns
    const ACROSS = 2 * siteReach() + 6
    const fit = () => Math.max(1, ACROSS / (FR * (el.clientWidth / el.clientHeight)))
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight, a = w / h, f = FR * fit()
      size.w = w; size.h = h
      renderer.setSize(w, h)
      measureClear()
      cam.left = (-f * a) / 2; cam.right = (f * a) / 2; cam.top = f / 2; cam.bottom = -f / 2; cam.updateProjectionMatrix()
      if (mode === 'model' || mode === 'intro') pivot.position.x = modelX()
    }
    const ro = new ResizeObserver(() => { resize(); placeCam() })
    // a tag's size changes only with its font
    const measureTags = () => labels.current.forEach((l, i) => { if (l) tagSize[i] = { w: l.offsetWidth, h: l.offsetHeight } })
    const tagRo = new ResizeObserver(measureTags)
    measureTags(); labels.current.forEach((l) => { if (l) tagRo.observe(l) })
    // the copy can change height after the model starts (fonts arriving, a returning visitor's name)
    const copyEl = document.querySelector('[data-clear=top]')

    // tweens
    let tweenRaf = 0
    let settle: ((done: boolean) => void) | null = null
    /** resolves true when it finishes, false if a newer tween replaced it */
    const tween = (to: Partial<typeof view>, ms: number, curve = ease) => {
      const fromV = { ...view }, t0 = performance.now()
      cancelAnimationFrame(tweenRaf); settle?.(false)
      return new Promise<boolean>((res) => {
        settle = res
        const step = () => {
          const k = Math.min(1, (performance.now() - t0) / ms), e = curve(k)
          for (const key in to) (view as Record<string, number>)[key] = (fromV as Record<string, number>)[key] + ((to as Record<string, number>)[key] - (fromV as Record<string, number>)[key]) * e
          if (k < 1) tweenRaf = requestAnimationFrame(step); else { settle = null; res(true) }
        }
        step()
      })
    }
    const timers: ReturnType<typeof setTimeout>[] = []
    const later = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms))

    let mode: 'intro' | 'model' | 'flying' = 'intro'
    resize(); ro.observe(el); if (copyEl) ro.observe(copyEl)

    const framed = (L: Live) => {
      const c = roomCenter(L.r), [, , bw, bh] = roomBBox(L.r), a = el.clientWidth / el.clientHeight, f = FR * fit()
      return { rot: Math.round(view.rot / (Math.PI * 2)) * Math.PI * 2, elev: Math.PI / 2 - 0.001, az: 0, zoom: Math.min((f * a) / (bw * 1.08), f / (bh * 1.08)), tx: pivot.position.x + c.x, tz: -c.y, lift: 0 }
    }
    /** the room's floor on screen, as insets from each edge: top, right, bottom, left */
    const floorBox = (L: Live) => {
      const [a, b, w, h] = roomBBox(L.r)
      const pts = [[a, b], [a + w, b], [a, b + h], [a + w, b + h]].map(([x, y]) => {
        const p = W(x, y), v = new Vector3(p.x, L.r.h, -p.y); pivot.localToWorld(v); v.project(cam)
        return [((v.x + 1) / 2) * el.clientWidth, ((1 - v.y) / 2) * el.clientHeight]
      })
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
      return [Math.min(...ys), el.clientWidth - Math.max(...xs), el.clientHeight - Math.max(...ys), Math.min(...xs)]
    }
    const inset = (b: number[], r: number) => `inset(${b[0]}px ${b[1]}px ${b[2]}px ${b[3]}px round ${r}px)`
    // climbing out of a room: the page's paper shrinks onto that room's floor, following it as the camera lifts
    // (measured each frame, so it stays glued to the room instead of aiming at where the room was), then fades into it
    let rise: { L: Live; t0: number } | null = null
    // the same 680ms as going in (a 420ms descent, then the 260ms wipe), played the other way round
    const RISE_MS = 560
    const riseStep = () => {
      if (!rise) return
      const p = (performance.now() - rise.t0) / RISE_MS
      if (p >= 1 || flown()) { floor.style.visibility = 'hidden'; floor.style.opacity = '1'; rise = null; return }
      const k = inOut(Math.min(1, p / 0.38)), b = floorBox(rise.L)
      floor.style.clipPath = inset(b.map((v) => v * k), 2 * k)
      floor.style.opacity = String(1 - smooth(0.3, 0.62, p))
    }
    // going in: a slow settle over the room before its page lifts off the floor
    const HOVER_MS = 420

    /** a room's outline on screen, from the pose the camera takes over it (kept for the pop-up in and out of it) */
    const outlineOnScreen = (L: Live): [number, number][] => {
      const v = new Vector3()
      return outlineShape(L.r).getSpacedPoints(72).slice(0, -1).map((p) => {
        v.set(p.x, L.r.h * L.g.scale.y, -p.y); pivot.localToWorld(v); v.project(cam)
        return [((v.x + 1) / 2) * el.clientWidth, ((1 - v.y) / 2) * el.clientHeight]
      })
    }
    const keepShapes = () => {
      const saved = { ...view }, rot = pivot.rotation.y
      for (const L of live) {
        Object.assign(view, framed(L)); pivot.rotation.y = view.rot
        placeCam(); pivot.updateMatrixWorld()
        roomShapes.set(L.r.href, outlineOnScreen(L))
      }
      Object.assign(view, saved); pivot.rotation.y = rot; placeCam(); pivot.updateMatrixWorld()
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
      // the camera settles over the room, then its page opens straight out of the room's floor (a pop-up, see pop.ts)
      void tween(framed(L), HOVER_MS, inOut).then((done) => { if (done) popTo(router.push, L.r.href, { poly: outlineOnScreen(L) }, 680) })
      return true
    }
    bindEnter(enter)
    // every room is fetched ahead, so entering one never waits on the network
    later(() => ROOMS.forEach((r) => router.prefetch(r.href)), 600)
    later(keepShapes, 900)

    // intro, or climbing out of the room we came from
    const flown = () => flight.room.current !== null
    const rebuild = () => { if (flown()) return; ctxSp.t = 1; live.forEach((o, i) => later(() => { o.sp.t = 1 }, 40 + i * 45)) }
    const back = from ? live.find((x) => x.r.id === from) : undefined
    if (reduced) {
      Object.assign(view, REST, { lift: 1 }); ctxSp.x = ctxSp.t = 1; live.forEach((o) => { o.sp.x = o.sp.t = 1 }); mode = 'model'
    } else if (back) {
      Object.assign(view, framed(back)); back.sp.x = back.sp.t = 1; mode = 'flying'; onFlying(true)
      placeCam()
      // reached by a pop-back, the room's page is shrinking onto its floor over the plan (pop.ts): no paper of our own,
      // and the climb starts as the page settles; otherwise our own paper covers the plan and shrinks onto the floor
      const popped = takeBack()
      if (!popped) { floor.style.transition = 'none'; floor.style.visibility = 'visible'; floor.style.opacity = '1'; floor.style.clipPath = 'inset(0px round 0px)' }
      const lift = () => requestAnimationFrame(() => requestAnimationFrame(() => {
        if (flown()) return
        if (!popped) rise = { L: back, t0: performance.now() }
        later(rebuild, 150)
        void tween({ ...REST, zoom: 1, tx: 0, tz: 0, lift: 1 }, RISE_MS, inOut).then((done) => { if (done && !flown()) { mode = 'model'; onFlying(false) } })
        later(() => onFlying(false), 420) // the copy comes back as the model settles, not after
      }))
      if (popped) later(lift, BACK_SHRINK_MS); else lift()
    } else {
      later(() => { if (flown()) return; rebuild(); void tween(REST, 800).then((done) => { if (done && !flown()) mode = 'model' }) }, 20)
    }

    // input
    const ray = new Raycaster(), ndc = new Vector2(-9, -9)
    let touch = false, bellHover = false
    // ring: it swings and sounds at once; the card opens beside it (fixed there, so it doesn't spin away while typing)
    const ring = () => {
      swing.strike(); sound.bell()
      if (bellEl.current && el.clientWidth > 640) {
        tmp.set(BELFRY_AT[0] - 50, 11.5, BELFRY_AT[1] - 38); pivot.localToWorld(tmp); tmp.project(cam)
        const w = bellEl.current.offsetWidth || 320, x = Math.min(el.clientWidth - w / 2 - 16, Math.max(w / 2 + 16, ((tmp.x + 1) / 2) * el.clientWidth))
        bellEl.current.style.transform = `translate(${x}px, ${((1 - tmp.y) / 2) * el.clientHeight}px) translate(-50%, calc(-100% - 12px))`
      }
      setBell('sending')
      void ringBell().then(setBell)
    }
    // a figure in front of a room is what the pointer is on: it wins over the room
    const pick = () => {
      // the pointer is off the model: nothing is under it, so there is nothing to search for
      if (ndc.x < -1) { bellHover = false; figHover = hover = null; return }
      ray.setFromCamera(ndc, cam)
      const hit = ray.intersectObjects([...cote.hits, ...figs.filter((f) => f.g.visible).map((f) => f.hit), ...pickables], false)[0]?.object
      bellHover = !!hit?.userData.bell
      figHover = (hit?.userData.fig as Fig | undefined) ?? null
      hover = figHover || bellHover ? null : ((hit?.userData.live as Live | undefined) ?? null)
    }
    let under: Live | null = null, heard: { room: Live | null; left: number } = { room: null, left: 0 }, moved = -Infinity
    let hover: Live | null = null, down: { x: number; y: number; lx: number; ly: number } | null = null, dragging = false
    const setNdc = (e: PointerEvent) => { const r = el.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1) }
    // picking a visitor up: the pointer moves on an upright plane through them, facing the viewer
    let holding: { f: Fig; joint: Joint; rag: Ragdoll } | null = null, longPress = 0
    const dragPlane = new Plane(), onPlane = new Vector3(), facing = new Vector3()
    const pointerLocal = (f: Fig): [number, number] | null => {
      ray.setFromCamera(ndc, cam)
      cam.getWorldDirection(facing); facing.y = 0; facing.normalize()
      f.g.updateMatrixWorld(); dragPlane.setFromNormalAndCoplanarPoint(facing, f.g.getWorldPosition(onPlane))
      if (!ray.ray.intersectPlane(dragPlane, onPlane)) return null
      f.g.worldToLocal(onPlane)
      return [onPlane.x, Math.max(0, onPlane.y)]
    }
    const hold = (f: Fig) => {
      const rag = f.w.grab(), at = pointerLocal(f)
      if (!at) { f.w.release(); return }
      holding = { f, joint: rag.nearest(at), rag }; rag.pin(holding.joint, at)
      el.classList.add(styles.grabbing)
    }
    const onDown = (e: PointerEvent) => {
      if (mode !== 'model') return
      setNdc(e); down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY }; dragging = false
      touch = e.pointerType !== 'mouse'
      if (touch) pick()
      el.setPointerCapture(e.pointerId)
      // a visitor is picked up at once with a mouse; on touch, a long press (a quick drag still turns the model)
      if (figHover && !reduced) {
        const f = figHover
        if (!touch) hold(f)
        else longPress = window.setTimeout(() => { if (down && !dragging) hold(f) }, 300)
      }
    }
    const onMove = (e: PointerEvent) => {
      setNdc(e); moved = performance.now()
      if (holding) { const at = pointerLocal(holding.f); if (at) holding.rag.pin(holding.joint, at); return }
      if (!down || mode !== 'model') return
      const dx = e.clientX - down.lx, dy = e.clientY - down.ly; down.lx = e.clientX; down.ly = e.clientY
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) { clearTimeout(longPress); dragging = true; el.classList.add(styles.grabbing) }
      if (dragging) {
        rotVel = dx * 0.006; view.rot += rotVel
        const ne = view.elev + dy * 0.004
        view.elev = ne < TILT[0] || ne > TILT[1] ? view.elev + dy * 0.001 : ne // rubber band: quarter speed past the limits
      }
    }
    const onUp = () => {
      clearTimeout(longPress)
      el.classList.remove(styles.grabbing)
      if (holding) { holding.f.w.release(); holding = null; down = null; dragging = false; return }
      if (down && !dragging && hover && mode === 'model') enter(hover.r.id)
      if (down && !dragging && bellHover && mode === 'model') ring()
      // on touch there is no hover: a tap shows a figure's label, a tap elsewhere hides it
      if (down && !dragging && touch) pinned = figHover && pinned !== figHover ? figHover : null
      down = null; dragging = false
      elevT = Math.min(TILT[1], Math.max(TILT[0], view.elev))
    }
    const onLeave = () => ndc.set(-9, -9)
    el.addEventListener('pointerdown', onDown); el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp); el.addEventListener('pointercancel', onUp); el.addEventListener('pointerleave', onLeave)

    // loop
    const tmp = new Vector3()
    let raf = 0
    let drawn: Theme | null = null
    // the scene in theme t: its colours, and its lights at the light as it stands
    const paint = (t: Theme) => { if (t !== drawn) { drawn = t; recolor(scene, t) } lightUp(t) }
    const loop = (now = performance.now()) => {
      raf = requestAnimationFrame(loop)
      if (document.hidden) return
      if (mode === 'model' && !dragging && !holding) {
        if (!reduced) { const idle = IDLE * (Math.sign(rotVel) || 1); rotVel += (idle - rotVel) * 0.035; view.rot += rotVel } // no pause: glide straight into the idle spin
        view.elev += (elevT - view.elev) * 0.12
      }
      pivot.rotation.y = view.rot
      if (film) {
        bellAt.set(0, 6.5, 0); cote.group.updateWorldMatrix(true, false); cote.group.localToWorld(bellAt); bellAt.project(cam)
        const r = el.getBoundingClientRect()
        el.dataset.bell = `${Math.round(r.left + (bellAt.x + 1) / 2 * r.width)},${Math.round(r.top + (1 - bellAt.y) / 2 * r.height)}`
      }
      if (mode === 'model' && !dragging && !down && !touch) {
        pick()
        // a room come onto by the pointer is heard; one that turns under a resting pointer, or is come back to at once, is not
        if (hover !== under) {
          if (hover && now - moved < 150 && (hover !== heard.room || now - heard.left > 350)) sound.ooh(stepOf(hover.r))
          if (under) heard = { room: under, left: now }
          under = hover
        }
      }
      el.classList.toggle(styles.hovering, (!!hover || bellHover) && !dragging && mode === 'model')
      el.classList.toggle(styles.grab, !!figHover && !dragging && mode === 'model')
      const springs = [ctxSp, ...live.flatMap((L) => [L.sp, L.hov])]
      for (const L of live) { if (mode === 'model') L.hov.t = L === hover || lit.current.includes(L.r.id) ? 1 : 0; (L.floor.material as MeshBasicMaterial).opacity = 0.03 + Math.max(0, L.hov.x) * 0.1 }
      for (const s of springs) { s.v += (s.t - s.x) * s.k; s.v *= s.d; s.x += s.v }
      ctx.scale.y = Math.max(0.001, ctxSp.x)
      // each room's name floats over it on a paper tag; tags that would touch are nudged apart, the higher one upward
      const tags: { lbl: HTMLDivElement; x: number; y: number; w: number; h: number }[] = []
      live.forEach((L, i) => {
        L.g.scale.y = Math.max(0.001, L.sp.x * (1 + L.hov.x * 0.18))
        const lbl = labels.current[i]; if (!lbl) return
        const c = L.r.tag ? planPoint(L.r.tag[0], L.r.tag[1]) : roomCenter(L.r); tmp.set(c.x, (L.r.tag?.[2] ?? L.r.h) * L.g.scale.y + 3, -c.y); pivot.localToWorld(tmp); tmp.project(cam)
        tags.push({ lbl, x: ((tmp.x + 1) / 2) * size.w, y: ((1 - tmp.y) / 2) * size.h, w: tagSize[i].w, h: tagSize[i].h })
        lbl.style.opacity = String(mode === 'intro' ? 0 : L.r.hidden ? Math.max(0, Math.min(1, L.hov.x)) : 1)
      })
      tags.sort((a, b) => b.y - a.y)
      // phones: a tag nudged up into the copy above goes sideways instead, kept on screen
      const ceil = view.lift > 0.5 ? clear.top : -Infinity, W = size.w
      for (let i = 0; i < tags.length; i++) for (let j = 0; j < i; j++) {
        const a = tags[j], b = tags[i] // b is the higher on screen (smaller y)
        if (Math.abs(a.x - b.x) >= (a.w + b.w) / 2 + 4 || a.y - b.y >= b.h + 3) continue
        const up = a.y - b.h - 3
        if (up - b.h >= ceil) { b.y = up; continue }
        const side = (a.w + b.w) / 2 + 4, right = a.x + side, left = a.x - side
        const fits = (x: number) => x - b.w / 2 >= 6 && x + b.w / 2 <= W - 6
        b.x = b.x >= a.x ? (fits(right) ? right : left) : (fits(left) ? left : right)
        b.x = Math.min(W - 6 - b.w / 2, Math.max(6 + b.w / 2, b.x))
      }
      for (const t of tags) t.lbl.style.transform = `translate(${t.x}px, ${t.y}px) translate(-50%, -100%)`
      relight()
      // the sun-path drawing builds with the context, and leaves with it when a room is entered
      const s = skyRef.current, shown = mode === 'intro' ? 0 : Math.max(0, Math.min(1, ctxSp.x))
      study.visible = !!s && shown > 0.02
      arcMat.opacity = 0.32 * shown; ringMat.opacity = 0.18 * shown
      const up = !!s && s.alt > 0
      if (s) dirOf(s.alt, s.az, sunPos).multiplyScalar(DOME)
      sunRay.visible = up
      if (up) { sunRay.geometry.attributes.position.setXYZ(0, sunPos.x, sunPos.y, sunPos.z); sunRay.geometry.attributes.position.needsUpdate = true; sunRay.computeLineDistances(); rayMat.opacity = 0.35 * shown }
      placeCam()
      riseStep()
      const put = (node: HTMLElement | null, v: Vector3 | null, o: number) => {
        if (!node) return
        if (!v || o <= 0) { node.style.opacity = '0'; return }
        tmp.copy(v); study.localToWorld(tmp); tmp.project(cam) // the study's own frame
        node.style.transform = `translate(${((tmp.x + 1) / 2) * size.w}px, ${((1 - tmp.y) / 2) * size.h}px) translate(-50%, -50%)`
        node.style.opacity = String(o)
      }
      hourPos.forEach((v, h) => put(hourEls.current[h], s ? v : null, shown * (s && Math.abs(h - hourNow(s)) < 0.6 ? 0.2 : 0.55)))
      put(sunEl.current, up ? sunPos : null, shown)
      put(northEl.current, s ? north : null, shown * 0.8)
      // the figures walk only while the model is at rest; they leave with it when a room is entered
      const nowT = performance.now(), dt = Math.min(0.1, (nowT - lastT) / 1000); lastT = nowT
      syncFigs()
      swing.step(dt); cote.bell.rotation.z = swing.angle // swings about the beam
      const people = mode === 'model' ? Math.max(0, Math.min(1, ctxSp.x)) : 0
      for (const f of figs) {
        // the figure's own x axis, in plan directions: where a dropped figure's sideways swing lands it
        const th = view.az - view.rot
        f.w.update(dt, [Math.cos(th), -Math.sin(th)])
        const [px, py] = f.w.position, a = f.w.alpha * people
        f.g.position.set(px - 50, 0, py - 38); f.hit.position.copy(f.g.position)
        f.g.rotation.y = view.az - view.rot // upright, turned to face the viewer
        f.g.visible = a > 0.01
        // the one under the pointer is inked in full, so it's clear whose label it is
        if (f.g.visible) setPose(f.g, f.w.figurePose(), FIGURE_H, a * (f === shownFig ? 1.6 : 1), theme.get())
      }
      if (pinned && !pinned.g.visible) pinned = null
      // no label while a visitor is held: it hangs away from where the label would point
      const show = mode === 'model' && !holding ? (figHover ?? pinned) : null
      if (show !== shownFig) { shownFig = show; setLabel({ visit: show?.visit ?? null, now: Date.now() }) }
      if (labelEl.current) {
        if (show) {
          const [px, py] = show.w.position
          tmp.set(px - 50, FIGURE_H + 0.15, py - 38); pivot.localToWorld(tmp); tmp.project(cam)
          labelEl.current.style.transform = `translate(${((tmp.x + 1) / 2) * size.w}px, ${((1 - tmp.y) / 2) * size.h}px) translate(-50%, calc(-100% - 14px))`
        }
        labelEl.current.style.opacity = show ? '1' : '0'
      }
      ink.draw(scene, cam, renderer.domElement, paint, now)
    }
    // shaders compile in parallel where the browser can, so the first frame doesn't stall the page
    let running = true
    renderer.compileAsync(scene, cam).catch(() => {}).then(() => { if (!running) return; loop(); onReady?.() })

    return () => {
      running = false
      cancelAnimationFrame(raf); cancelAnimationFrame(tweenRaf); timers.forEach(clearTimeout); ro.disconnect(); tagRo.disconnect()
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp); el.removeEventListener('pointercancel', onUp); el.removeEventListener('pointerleave', onLeave)
      scene.traverse((o) => { (o as Mesh).geometry?.dispose?.() })
      ink.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
      flight.reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced])

  return (
    <>
      <div ref={host} className={styles.gl} aria-hidden="true" data-ink-3d="" />
      {ROOMS.map((r, i) => (
        <div key={r.id} ref={(n) => { labels.current[i] = n }} className={styles.lbl} data-main={r.aside || r.hidden ? undefined : ''} aria-hidden="true" data-ink-live="">
          <b>{r.label.toUpperCase()}</b>
        </div>
      ))}
      {Array.from({ length: 24 }, (_, h) => (
        <div key={h} ref={(n) => { hourEls.current[h] = n }} className={styles.hour} aria-hidden="true" data-ink-live="">
          <i />{LABELLED.get(h) && <span>{LABELLED.get(h)}</span>}
        </div>
      ))}
      <div ref={sunEl} className={styles.sunMark} aria-hidden="true" data-ink-live="">
        <svg viewBox="-12 -12 24 24"><circle r="4.2" />{Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a)
          return <line key={i} x1={c * 6.6} y1={s * 6.6} x2={c * 10} y2={s * 10} />
        })}</svg>
      </div>
      <div ref={northEl} className={styles.north} aria-hidden="true" data-ink-live="">N</div>
      <VisitorLabel ref={labelEl} visit={label.visit} now={label.now} />
      <BellCard ref={bellEl} status={bell} onClose={closeBell} onNote={sendNote} />
      <div ref={floorEl} className={styles.floor} aria-hidden="true" />
    </>
  )
}
