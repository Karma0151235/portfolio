'use client'
import { inkPass } from '@/sketch/inkPass'
import { useEffect, useRef } from 'react'
import {
  BoxGeometry, CircleGeometry, CylinderGeometry, DirectionalLight, EdgesGeometry, Group, HemisphereLight, LineBasicMaterial,
  LineLoop, LineSegments, Mesh, MeshLambertMaterial, OrthographicCamera, PCFShadowMap, PlaneGeometry, Raycaster, Scene,
  ShadowMaterial, SRGBColorSpace, TextureLoader, Vector2, WebGLRenderer, BufferGeometry, Float32BufferAttribute, type Material, type Object3D,
} from 'three'
import { INK } from '@/styles/tokens'
import { piano } from '@/ui/piano'
import { lid, musicOn } from '@/ui/sound'
import styles from './songschool.module.css'
import { revealOnFirstFrame } from '@/sketch/reveal'
import { theme, type Theme } from '@/ui/theme'
import { recolor } from '@/sketch/theme3d'

/** a ring of n points in the xz plane */
const ring = (r: number, n = 96) => {
  const g = new BufferGeometry(), p: number[] = []
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; p.push(Math.cos(a) * r, 0, Math.sin(a) * r) }
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  return g
}

const PLATTER = { x: -6, z: 0 }
const RPS = 0.3 // a slow, calm turn
const ARM_REST = -0.05, ARM_PLAY = 0.42

/**
 * The Song School's turntable, as a white card model: plinth, platter, the record now playing (its label
 * is its sleeve picture), a tonearm that swings onto the record while sound is on, and a clear dust cover that is
 * the volume: drag it open and the music comes out louder and brighter, close it and it stops. Each melody note
 * sends a ring out across the deck, so it is plain where the music comes from.
 */
export default function Turntable({ reduced, labels, onFail }: { reduced: boolean; labels: Record<string, string>; onFail(): void }) {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = host.current!
    let renderer: WebGLRenderer
    try { renderer = new WebGLRenderer({ antialias: true, alpha: true, stencil: true }) } catch { onFail(); return }
    const ink = inkPass(renderer)
    revealOnFirstFrame(renderer)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap
    el.appendChild(renderer.domElement)

    const scene = new Scene()
    const cam = new OrthographicCamera(-1, 1, 1, -1, -200, 400)
    scene.add(new HemisphereLight(0xffffff, 0xdfe4f2, 2.2))
    const sun = new DirectionalLight(0xffffff, 1.5); sun.position.set(-30, 70, 40); sun.castShadow = true
    Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 })
    sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4; scene.add(sun)
    const ground = new Mesh(new PlaneGeometry(200, 200), new ShadowMaterial({ opacity: 0.08 }))
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground)

    const card = new MeshLambertMaterial({ color: 0xfdfdfe })
    const line = (o: number) => new LineBasicMaterial({ color: INK, transparent: true, opacity: o })
    const solid = (g: BufferGeometry, m: Material = card, edgeOpacity = 0.7) => {
      const grp = new Group(), mesh = new Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true
      grp.add(mesh, new LineSegments(new EdgesGeometry(g, 30), line(edgeOpacity)))
      return grp
    }

    // the deck
    const deck = new Group(); scene.add(deck)
    const plinth = solid(new BoxGeometry(44, 4, 32)); plinth.position.y = 2; deck.add(plinth)
    const platter = solid(new CylinderGeometry(12.6, 12.6, 1.4, 64), card, 0.55); platter.position.set(PLATTER.x, 4.7, PLATTER.z); deck.add(platter)
    // the tonearm: a pivot post, an arm, a headshell
    const post = solid(new CylinderGeometry(2, 2.4, 3, 24)); post.position.set(13.5, 5.5, -10); deck.add(post)
    const arm = new Group(); arm.position.set(13.5, 7.4, -10); deck.add(arm)
    const rod = solid(new BoxGeometry(0.8, 0.8, 19), card, 0.8); rod.position.set(0, 0, 9.5); arm.add(rod)
    const shell = solid(new BoxGeometry(2.4, 0.9, 3.4), card, 0.9); shell.position.set(-0.6, -0.4, 19.6); shell.rotation.y = 0.35; arm.add(shell)
    const weight = solid(new CylinderGeometry(1.6, 1.6, 2.4, 20), card, 0.6); weight.rotation.x = Math.PI / 2; weight.position.set(0, 0, -2.6); arm.add(weight)
    // the dust cover, hinged at the back: the volume. Clear acrylic, so the record shows through it
    const LID = { w: 45, h: 9, d: 33 }
    const lidG = new BoxGeometry(LID.w, LID.h, LID.d); lidG.translate(0, LID.h / 2, LID.d / 2)
    const lidMesh = new Mesh(lidG, new MeshLambertMaterial({ color: 0xeef1fb, transparent: true, opacity: 0.16, depthWrite: false }))
    const hinge = new Group(); hinge.position.set(0, 4, -LID.d / 2); deck.add(hinge)
    hinge.add(lidMesh, new LineSegments(new EdgesGeometry(lidG), line(0.75)))
    // a little tab on the front edge, the place to lift it by
    const tab = solid(new BoxGeometry(6, 1.2, 1.2), card, 0.9); tab.position.set(0, 0.6, LID.d + 0.6); hinge.add(tab)
    let lidA = lid.shown()
    // a speaker grille along the front edge, the music's way out
    for (let i = 0; i < 6; i++) {
      const slot = new LineSegments(new EdgesGeometry(new BoxGeometry(5, 0.01, 0.6)), line(0.35))
      slot.position.set(12 + (i % 2) * 6, 4.02, 8 + Math.floor(i / 2) * 2.4); deck.add(slot)
    }

    // records: one on the platter, one in flight when changing
    const loader = new TextureLoader()
    const makeRecord = (id: string, colour: string) => {
      const g = new Group()
      // in dark the record is the other way round: a pale disc with dark grooves on the graphite deck
      const vinyl = new MeshLambertMaterial({ color: 0x1d2333 }); vinyl.userData.dark = 0xdfe4f0
      const disc = new Mesh(new CylinderGeometry(11.6, 11.6, 0.35, 72), vinyl)
      disc.castShadow = true; g.add(disc)
      for (let r = 4.8; r < 11.4; r += 0.75) {
        const m = line(r > 11 ? 0.5 : 0.18); m.userData.dark = 0x2c3554
        const gr = new LineLoop(ring(r), m); gr.position.y = 0.19; g.add(gr)
      }
      // the label is the record's sleeve picture, so the one you chose is the one you see go on
      const labelMat = new MeshLambertMaterial({ color: colour })
      if (labels[id]) loader.load(labels[id], (tex) => { tex.colorSpace = SRGBColorSpace; labelMat.map = tex; labelMat.color.set(0xffffff); labelMat.needsUpdate = true })
      const label = new Mesh(new CircleGeometry(4, 48), labelMat)
      label.rotation.x = -Math.PI / 2; label.position.y = 0.19; g.add(label)
      // a mark on the label, so the turn is visible
      const mark = new Mesh(new PlaneGeometry(0.5, 3), new MeshLambertMaterial({ color: 0xfdfdfe }))
      mark.rotation.x = -Math.PI / 2; mark.position.set(0, 0.2, 2.2); g.add(mark)
      recolor(g, theme.at(host.current)) // a record put on later is made in the page's theme
      return g
    }
    let record = makeRecord(piano.hymn().id, piano.hymn().colour)
    record.position.set(PLATTER.x, 5.6, PLATTER.z); deck.add(record)
    let leaving: { g: Group; t0: number } | null = null
    let arriving: { g: Group; t0: number } | null = null

    // rings: each melody note, out across the deck
    const ripples: { m: LineLoop; t0: number }[] = []
    const offNote = piano.onNote((melody) => {
      if (!melody || reduced || ripples.length > 12) return
      const m = new LineLoop(ring(1), line(0.5)); m.position.set(PLATTER.x, 5.9, PLATTER.z); scene.add(m)
      ripples.push({ m, t0: performance.now() })
    })
    const offHymn = piano.onHymn((h) => {
      if (record.userData.id === h.id) return
      if (reduced) { deck.remove(record); record = makeRecord(h.id, h.colour); record.userData.id = h.id; record.position.set(PLATTER.x, 5.6, PLATTER.z); deck.add(record); return }
      leaving = { g: record, t0: performance.now() }
      record = makeRecord(h.id, h.colour); record.userData.id = h.id; record.position.set(PLATTER.x + 40, 14, PLATTER.z + 14); deck.add(record)
      arriving = { g: record, t0: performance.now() }
    })
    record.userData.id = piano.hymn().id

    // camera: a fixed axonometric view, gently breathing
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight, a = w / h, f = Math.max(52, 82 / Math.min(a, 1.4))
      renderer.setSize(w, h)
      cam.left = (-f * a) / 2; cam.right = (f * a) / 2; cam.top = f / 2; cam.bottom = -f / 2; cam.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize); ro.observe(el); resize()

    // input: lift the lid by dragging it (up or right opens); a click on a closed lid opens it to where it was left
    const ray = new Raycaster(), ndc = new Vector2(-9, -9)
    const onLid = (e: PointerEvent) => {
      const r = el.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, cam)
      return ray.intersectObjects([lidMesh, tab], true).length > 0
    }
    let drag: { x: number; y: number; v: number; moved: boolean } | null = null
    const onDown = (e: PointerEvent) => {
      if (!onLid(e)) return
      el.setPointerCapture?.(e.pointerId)
      drag = { x: e.clientX, y: e.clientY, v: lid.shown(), moved: false }
    }
    const onMove = (e: PointerEvent) => {
      if (!drag) { el.style.cursor = onLid(e) ? 'grab' : ''; return }
      const dy = drag.y - e.clientY, dx = e.clientX - drag.x
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true
      if (drag.moved) { el.style.cursor = 'grabbing'; lid.set(drag.v + dy / 140 + dx / 220) }
    }
    const onUp = () => {
      if (drag && !drag.moved && lid.shown() === 0) lid.reopen()
      drag = null; el.style.cursor = ''
    }
    el.addEventListener('pointerdown', onDown); el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp); el.addEventListener('pointercancel', onUp)

    let raf = 0, spin = 0, last = performance.now(), armA = ARM_REST
    const lerp = (a: number, b: number, k: number) => a + (b - a) * k
    let drawn: Theme | null = null
    const paint = (t: Theme) => { if (t !== drawn) { drawn = t; recolor(scene, t) } }
    const loop = (frameAt?: number) => {
      raf = requestAnimationFrame(loop)
      if (document.hidden) return
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now
      const playing = musicOn() && piano.playing()
      // platter eases up to speed and coasts down
      spin = lerp(spin, playing ? RPS : 0, reduced ? 1 : 0.04)
      const turn = spin * Math.PI * 2 * dt
      platter.rotation.y -= turn; record.rotation.y -= turn
      armA = lerp(armA, playing && !arriving ? ARM_PLAY : ARM_REST, reduced ? 1 : 0.08)
      lidA = lerp(lidA, lid.shown(), reduced ? 1 : 0.18)
      hinge.rotation.x = -lidA * 1.35 // closed flat; wide open is about 77 degrees
      arm.rotation.y = -armA
      // record change: the old one lifts and slides away, the new one arcs in from the crate
      const T = 620
      if (leaving) {
        const k = Math.min(1, (now - leaving.t0) / T), e = 1 - Math.pow(1 - k, 3)
        leaving.g.position.set(PLATTER.x - 40 * e, 5.6 + Math.sin(e * Math.PI) * 8, PLATTER.z + 10 * e)
        if (k >= 1) { deck.remove(leaving.g); leaving = null }
      }
      if (arriving) {
        const k = Math.min(1, (now - arriving.t0 - 120) / T), e = k < 0 ? 0 : 1 - Math.pow(1 - k, 3)
        arriving.g.position.set(PLATTER.x + 40 * (1 - e), 5.6 + Math.sin((1 - e) * Math.PI / 2) * 8.4, PLATTER.z + 14 * (1 - e))
        if (k >= 1) { arriving.g.position.set(PLATTER.x, 5.6, PLATTER.z); arriving = null }
      }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i], k = (now - r.t0) / 2400
        if (k >= 1) { scene.remove(r.m); r.m.geometry.dispose(); ripples.splice(i, 1); continue }
        r.m.scale.setScalar(12 + k * 30)
        ;(r.m.material as LineBasicMaterial).opacity = 0.45 * (1 - k)
      }
      const R = 160, elev = 0.62, az = -0.55 + (reduced ? 0 : Math.sin(now / 9000) * 0.05)
      cam.position.set(Math.sin(az) * Math.cos(elev) * R, Math.sin(elev) * R, Math.cos(az) * Math.cos(elev) * R)
      cam.lookAt(0, 10, -5) // aimed above the deck, so the lid has room to open in frame
      ink.draw(scene, cam, renderer.domElement, paint, frameAt ?? now)
    }
    // shaders compile in parallel where the browser can, so the first frame doesn't stall the page
    let live = true
    renderer.compileAsync(scene, cam).catch(() => {}).then(() => { if (live) loop() })

    return () => {
      live = false
      cancelAnimationFrame(raf); ro.disconnect(); offNote(); offHymn()
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp); el.removeEventListener('pointercancel', onUp)
      scene.traverse((o: Object3D) => { (o as Mesh).geometry?.dispose?.() })
      ink.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
    }
  }, [reduced, labels, onFail])

  return <div ref={host} className={styles.deck} aria-hidden="true" data-ink-3d="" />
}

