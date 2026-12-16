'use client'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { DirectionalLight, Group, HemisphereLight, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShadowMaterial, Vector3 } from 'three'
import type { FigureSpec, LabelSpec } from '@/content/types'
import { useReducedMotion } from '@/ui/useReducedMotion'
import { BUILDERS } from './builders'
import { subscribeNever, webGLServerSnapshot, webGLSnapshot } from './hasWebGL'
import { clamp } from './progress'
import { rng } from './rng'
import { useSketchStage } from './SketchStage'
import styles from './figure.module.css'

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

type Props = { spec: FigureSpec; seed: number; n: number; track?: React.RefObject<HTMLElement | null>; clip?: React.RefObject<HTMLElement | null>; className?: string }

export function Figure({ spec, seed, n, track, clip, className }: Props) {
  const stage = useSketchStage()
  const reduced = useReducedMotion()
  const el = useRef<HTMLElement>(null)
  const chips = useRef<(HTMLDivElement | null)[]>([])
  const lines = useRef<(SVGLineElement | null)[]>([])
  const dots = useRef<(SVGCircleElement | null)[]>([])
  const gl = useSyncExternalStore(subscribeNever, webGLSnapshot, webGLServerSnapshot)
  const mode: 'pending' | 'gl' | 'static' = gl === null ? 'pending' : gl && BUILDERS[spec.builder] ? 'gl' : 'static'

  useEffect(() => {
    if (mode !== 'gl' || !stage || !el.current) return
    const { scene, root, cam } = makeScene()
    const built = BUILDERS[spec.builder]!(root, spec.params, rng(seed))
    const v = new Vector3()
    const resolve = (l: LabelSpec) => (typeof l.anchor === 'string' ? (built.anchors[l.anchor]?.() ?? new Vector3()) : v.set(...l.anchor))
    const remove = stage.add({
      el: el.current, track: track?.current, clip: clip?.current, scene, cam, root, frustum: spec.frustum ?? 15, lookY: built.lookY ?? 1.6, reduced,
      update: built.update,
      place(w, h, p) {
        spec.labels.forEach((l, i) => {
          const chip = chips.current[i], ln = lines.current[i], dot = dots.current[i]
          if (!chip || !ln || !dot) return
          const pt = resolve(l).clone(); root.localToWorld(pt); pt.project(cam)
          const ax = ((pt.x + 1) / 2) * w, ay = ((1 - pt.y) / 2) * h
          const cy = Math.max(40, Math.min(h - 60, ay + (l.dy ?? 0)))
          const cw = chip.offsetWidth, cx = l.side === 'left' ? 14 : w - 14 - cw
          const show = clamp((p - (l.showAt ?? 0.45)) / 0.25)
          chip.style.transform = `translate(${cx}px, ${cy}px) translateY(-50%)`
          chip.style.opacity = String(show)
          const ex = l.side === 'left' ? cx + cw : cx
          ln.setAttribute('x1', String(ax)); ln.setAttribute('y1', String(ay)); ln.setAttribute('x2', String(ex)); ln.setAttribute('y2', String(cy))
          dot.setAttribute('cx', String(ax)); dot.setAttribute('cy', String(ay))
          ln.style.opacity = String(show * 0.7); dot.style.opacity = String(show)
        })
      },
    })
    return () => {
      remove()
      scene.traverse((o) => { const m = o as Mesh; m.geometry?.dispose?.() })
    }
  }, [mode, stage, spec, seed, reduced, track, clip])

  return (
    <figure ref={el} className={`${styles.viz} ${className ?? ''}`} data-mode={mode}>
      {mode === 'gl' && (
        <>
          <svg className={styles.lead} aria-hidden="true">
            {spec.labels.map((l, i) => (
              <g key={i} style={{ color: l.red ? 'var(--red)' : 'var(--ink)' }}>
                <line ref={(r) => { lines.current[i] = r }} stroke="currentColor" />
                <circle ref={(r) => { dots.current[i] = r }} r={3} fill="currentColor" />
              </g>
            ))}
          </svg>
          {spec.labels.map((l, i) => (
            <div key={i} ref={(r) => { chips.current[i] = r }} className={`${styles.chip} ${l.red ? styles.red : ''}`}>
              <b>{l.value}</b>{l.caption}
            </div>
          ))}
        </>
      )}
      {mode !== 'gl' && (
        <ul className={styles.static}>
          {spec.labels.map((l, i) => (
            <li key={i} className={l.red ? styles.red : ''}><b>{l.value}</b>{l.caption}</li>
          ))}
        </ul>
      )}
      <figcaption className={styles.cap}>FIG. {n} · {spec.caption.toUpperCase()}</figcaption>
    </figure>
  )
}
