'use client'
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { FIELDS, education } from '@/content/education'
import type { LogoDef } from '@/logos'
import tt from '@/rooms/turntable.module.css'
import { subscribeNever, webGLServerSnapshot, webGLSnapshot } from '@/sketch/hasWebGL'
import { sound } from '@/ui/sound'
import { useReducedMotion } from '@/ui/useReducedMotion'
import type { Strata as Scene } from './strataScene'
import styles from './education.module.css'

type Chip = { name: string; color?: string; ids: number[] | null; sep?: boolean; count?: number }
const ids = (f: (e: (typeof education)[number]) => boolean) => education.flatMap((e, i) => (f(e) ? [i] : []))
const CHIPS: Chip[] = [
  { name: 'All', ids: null },
  ...(Object.keys(FIELDS) as (keyof typeof FIELDS)[]).map((k, n, all) => ({ name: k, color: FIELDS[k], ids: ids((e) => e.field === k), sep: n === all.length - 1 })),
  ...(['Degree', 'Programme'] as const).map((k) => { const m = ids((e) => e.kind === k); return { name: k, ids: m, count: m.length } }),
]

/**
 * Education as layers, one per school, as thick as the time spent there, earliest at the bottom. A chip pushes its
 * layers out a little (Degree: all three degrees; Computer Science: the degree and 42); a layer, or its name in the
 * card, slides it out like a drawer and opens it in the card. Without WebGL, the plain sections stand in.
 * The crests arrive from the server (path data for the canvas, drawn marks for the card), so no logo library ships here.
 */
export function Strata({ fallback, logos, marks }: { fallback: React.ReactNode; logos: LogoDef[][]; marks: React.ReactNode[][] }) {
  const gl = useSyncExternalStore(subscribeNever, webGLSnapshot, webGLServerSnapshot)
  const reduced = useReducedMotion()
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<Scene | null>(null)
  const [chip, setChip] = useState(0)
  const [open, setOpen] = useState(-1)
  const openRef = useRef(-1)

  const show = (i: number) => {
    const n = i === openRef.current ? -1 : i // a second press closes it
    sound.note(Math.max(0, n), 'open')
    openRef.current = n; setOpen(n); scene.current?.open(n)
  }

  useEffect(() => {
    if (!gl || !host.current) return
    let gone = false
    import('./strataScene').then(({ createStrata }) => {
      if (gone || !host.current) return
      scene.current = createStrata({
        host: host.current, reduced,
        layers: education.map((e, i) => ({ color: FIELDS[e.field], thickness: e.thickness, logos: logos[i] })),
        onPick: (i) => show(i),
      })
      scene.current.arrive()
    })
    return () => { gone = true; scene.current?.dispose(); scene.current = null }
  }, [gl, reduced, logos])

  const bar = useRef<HTMLDivElement>(null)
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null)
  useLayoutEffect(() => {
    const measure = () => { const b = bar.current?.querySelectorAll<HTMLButtonElement>('button')[chip]; if (b) setPill({ x: b.offsetLeft, w: b.offsetWidth }) }
    measure(); window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [chip])

  // a chip pushes all its layers out together; any open drawer goes back in. A second press lets it go.
  const pick = (k: number) => {
    const n = k === chip && k !== 0 ? 0 : k
    setChip(n); openRef.current = -1; setOpen(-1); scene.current?.open(-1); scene.current?.select(CHIPS[n].ids)
  }

  if (gl === false) return <>{fallback}</>

  const members = CHIPS[chip].ids ?? education.map((_, i) => i)
  const e = open >= 0 ? education[open] : null

  return (
    <section className={`${tt.room} ${styles.strata}`} aria-label="Education">
      <div className={tt.chips} role="toolbar" aria-label="Sort the education" ref={bar}>
        {pill && <span className={tt.pill} style={{ transform: `translateX(${pill.x}px)`, width: pill.w }} aria-hidden="true" />}
        {CHIPS.map((c, k) => (
          <button key={c.name} type="button" className={tt.chip} aria-pressed={k === chip} onClick={() => pick(k)}>
            {c.color && <i className={tt.dot} style={{ background: c.color }} aria-hidden="true" />}{c.name}
            {c.count !== undefined && <span className={tt.count}>{c.count}</span>}
            {c.sep && <span className={tt.sep} aria-hidden="true" />}
          </button>
        ))}
      </div>

      <div className={styles.split}>
        <div className={styles.stage} ref={host} aria-hidden="true" />
        <div className={styles.card} aria-live="polite">
          {e ? (
            <div key={open} className={styles.inner}>
              <div className="eyebrow"><i className={tt.dot} style={{ background: FIELDS[e.field] }} /> {e.field} · {e.kind}</div>
              <h2 className={styles.school}>{e.school}</h2>
              <p className={styles.cred}>{e.credential}</p>
              <div className={`eyebrow ${styles.when}`}>{e.dates}</div>
              <ul className={styles.points}>{e.points.map((p) => <li key={p}>{p}</li>)}</ul>
              {!!marks[open]?.length && <div className={styles.marks}>{marks[open]}</div>}
              <button type="button" className={styles.close} onClick={() => show(open)}>Close <span aria-hidden="true">↑</span></button>
            </div>
          ) : (
            <div key={`list${chip}`} className={styles.inner}>
              <div className="eyebrow">{chip ? `${CHIPS[chip].name} · ${members.length}` : 'Four layers, earliest at the bottom'}</div>
              <ol className={styles.list}>
                {members.slice().reverse().map((i) => (
                  <li key={education[i].id}>
                    <button type="button" onClick={() => show(i)}>
                      <i className={tt.dot} style={{ background: FIELDS[education[i].field] }} aria-hidden="true" />
                      <span><b>{education[i].school}</b><small>{education[i].credential} · {education[i].dates}</small></span>
                    </button>
                  </li>
                ))}
              </ol>
              <p className={styles.hint}>Click a layer, or a name, to open it.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
