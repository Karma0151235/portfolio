'use client'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { FIELDS, education } from '@/content/education'
import type { LogoDef } from '@/logos'
import { LogoMark } from '@/ui/LogoMark'
import tt from '@/rooms/turntable.module.css'
import { subscribeWebGL, webGLFailed, webGLServerSnapshot, webGLSnapshot } from '@/sketch/hasWebGL'
import { sound } from '@/ui/sound'
import { usePill } from '@/ui/usePill'
import { useReducedMotion } from '@/ui/useReducedMotion'
import type { Strata as Scene } from './strataScene'
import styles from './education.module.css'
import { Sections } from './Sections'
import { Ties } from './Ties'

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
 * The crests' outlines arrive from the server once, and are drawn from that one copy on the layers, in the card and in
 * the sections: sent as finished drawings for each, they made this the heaviest page on the site.
 */
export function Strata({ logos, ties }: { logos: LogoDef[][]; ties: LogoDef[][] }) {
  const gl = useSyncExternalStore(subscribeWebGL, webGLSnapshot, webGLServerSnapshot)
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
      try { scene.current = createStrata({
        host: host.current, reduced,
        layers: education.map((e, i) => ({ color: FIELDS[e.field], thickness: e.thickness, logos: logos[i] })),
        onPick: (i) => show(i),
      }) } catch { webGLFailed(); return }
      scene.current.arrive()
      // a layer asked for by the address (a school's logo on the plan) slides out once the stack has landed
      if (openRef.current >= 0) scene.current.open(openRef.current)
    })
    return () => { gone = true; scene.current?.dispose(); scene.current = null }
  }, [gl, reduced, logos])

  // /education?open=um: that school's card is open on arrival, its layer out
  useEffect(() => {
    const i = education.findIndex((e) => e.id === new URLSearchParams(location.search).get('open'))
    if (i < 0) return
    // on the first frame, so the page is drawn before the card changes
    const raf = requestAnimationFrame(() => { openRef.current = i; setOpen(i); scene.current?.open(i) })
    return () => cancelAnimationFrame(raf)
  }, [])

  const bar = useRef<HTMLDivElement>(null)
  const pill = usePill(bar, chip)

  // a chip pushes all its layers out together; any open drawer goes back in. A second press lets it go.
  const pick = (k: number) => {
    const n = k === chip && k !== 0 ? 0 : k
    setChip(n); openRef.current = -1; setOpen(-1); scene.current?.open(-1); scene.current?.select(CHIPS[n].ids)
  }

  if (gl === false) return <Sections logos={logos} ties={ties} />

  const members = CHIPS[chip].ids ?? education.map((_, i) => i)
  const e = open >= 0 ? education[open] : null

  return (
    <section className={`${tt.room} ${styles.strata}`} aria-label="Education">
      <div className={tt.chips} role="toolbar" aria-label="Sort the education" ref={bar}>
        {pill && <span className={tt.pill} style={pill} aria-hidden="true" />}
        {CHIPS.map((c, k) => (
          <button key={c.name} type="button" className={tt.chip} aria-pressed={k === chip} onClick={() => pick(k)}>
            {c.color && <i className={tt.dot} style={{ background: c.color }} aria-hidden="true" />}{c.name}
            {c.count !== undefined && <span className={tt.count}>{c.count}</span>}
            {c.sep && <span className={tt.sep} aria-hidden="true" />}
          </button>
        ))}
      </div>

      <div className={styles.split}>
        <div className={styles.stage} ref={host} aria-hidden="true" data-ink-3d="" />
        <div className={styles.card} aria-live="polite">
          {e ? (
            <div key={open} className={styles.inner}>
              <div className="eyebrow"><i className={tt.dot} style={{ background: FIELDS[e.field] }} /> {e.field} · {e.kind}</div>
              <h2 className={styles.school}>{e.school}</h2>
              <p className={styles.cred}>{e.credential}</p>
              <div className={`eyebrow ${styles.when}`}>{e.dates}</div>
              <ul className={styles.points}>{e.points.map((p) => <li key={p}>{p}</li>)}</ul>
              <Ties e={e} />
              {!!(logos[open].length + ties[open].length) && (
                <div className={styles.marks}>
                  {logos[open].map((l) => <LogoMark key={l.name} logo={l} strokeWidth={0.7} />)}
                  {ties[open].map((l) => <LogoMark key={l.name} logo={l} strokeWidth={0.35} className={styles.tie} />)}
                </div>
              )}
              <button type="button" className={styles.close} onClick={() => show(open)}>Close <span aria-hidden="true">↑</span></button>
            </div>
          ) : (
            <div key={`list${chip}`} className={styles.inner}>
              <div className="eyebrow">{chip ? `${CHIPS[chip].name} · ${members.length}` : `${['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][education.length] ?? education.length} layers, earliest at the bottom`}</div>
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
