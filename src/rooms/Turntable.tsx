'use client'
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import { insetsOf, popTo } from '@/pop/pop'
import type { LogoDef } from '@/logos'
import { subscribeNever, webGLServerSnapshot, webGLSnapshot } from '@/sketch/hasWebGL'
import { NoteLink } from '@/ui/NoteLink'
import { sound } from '@/ui/sound'
import { useReducedMotion } from '@/ui/useReducedMotion'
import type { Turntable as Scene } from './turntableScene'
import styles from './turntable.module.css'

export type TurntableItem = {
  slug: string; href: string; title: string; org: string
  num: string; cap: string
  /** the colour of its category (washes the pillar), and the caption's line above the title */
  color: string; eyebrow: string
  logos: LogoDef[]
  date?: string
}
/** a chip: its members (null for all); sep draws a hairline after it; count shows a tally (a zero greys it out) */
export type TurntableFilter = { name: string; color?: string; ids: number[] | null; sep?: boolean; count?: number }

/**
 * A room of card pillars: a turntable (Projects) or a colonnade in date order (Experience). The chips sort them by
 * category (each category washes its pillars in one colour) or by a thread that cuts across categories.
 * The index under it is the plain list of links, for keyboards, screen readers and anyone who'd rather click.
 */
export function Turntable({ items, filters, fallback, name, layout = 'ring' }: {
  items: TurntableItem[]; filters: TurntableFilter[]; fallback: React.ReactNode; name: string; layout?: 'ring' | 'row'
}) {
  const gl = useSyncExternalStore(subscribeNever, webGLSnapshot, webGLServerSnapshot)
  const reduced = useReducedMotion()
  const router = useRouter()
  const host = useRef<HTMLDivElement>(null)
  // a pillar opens its story out of where the chosen pillar stands: the front of the ring, or its place in the row
  const openAt = (i: number) => {
    const r = host.current?.getBoundingClientRect()
    if (!r) { router.push(items[i].href); return }
    const w = r.width * (layout === 'row' ? 0.2 : 0.16), h = r.height * 0.62, top = r.top + r.height * 0.16
    const cx = r.left + r.width * (layout === 'row' ? 0.5 + (i - (items.length - 1) / 2) * 0.27 : 0.5)
    popTo(router.push, items[i].href, { rect: insetsOf({ top, bottom: top + h, left: cx - w / 2, right: cx + w / 2 }), radius: 4 })
  }
  const labels = useRef<HTMLDivElement>(null)
  const scene = useRef<Scene | null>(null)
  // the pillar facing you, and the one it replaced (its caption slides out the other way)
  const [cap, setCap] = useState<{ i: number; dir: number; n: number; prev: number }>({ i: 0, dir: 1, n: 0, prev: -1 })
  const front = cap
  const [filter, setFilter] = useState(0)

  useEffect(() => {
    if (!gl || !host.current || !labels.current) return
    let gone = false
    import('./turntableScene').then(({ createTurntable }) => {
      if (gone || !host.current || !labels.current) return
      scene.current = createTurntable({
        host: host.current, labels: labels.current, reduced, layout,
        pillars: items.map((it) => ({ title: it.title, color: it.color, logos: it.logos, date: it.date })),
        onFront: (i, dir) => setCap((c) => (c.i === i ? c : { i, dir, n: c.n + 1, prev: c.i })),
        onHover: () => {},
        // a pillar only comes forward; Read the story (or Enter) is the way in
        onOpen: () => {},
      })
      scene.current.arrive()
    })
    return () => { gone = true; scene.current?.dispose(); scene.current = null }
    // the scene is built once per mount; items come from static content
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, reduced])

  // the pill slides under the chosen chip
  const bar = useRef<HTMLDivElement>(null)
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null)
  useLayoutEffect(() => {
    const measure = () => {
      const b = bar.current?.querySelectorAll<HTMLButtonElement>('button')[filter]
      if (b) setPill({ x: b.offsetLeft, w: b.offsetWidth })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [filter])

  // a second press on the chosen chip lets it go, back to all
  const pick = (k: number) => { const n = k === filter && k !== 0 ? 0 : k; setFilter(n); scene.current?.select(filters[n].ids) }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); scene.current?.step(1) }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); scene.current?.step(-1) }
    else if (e.key === 'Enter') { e.preventDefault(); sound.note(front.i, 'open'); openAt(front.i) }
  }

  if (gl === false) return <>{fallback}</>

  const active = filters[filter].ids

  return (
    <section className={styles.room} aria-label={name} data-layout={layout}>
      <div className={styles.chips} role="toolbar" aria-label={`Sort the ${name.toLowerCase()}`} ref={bar}>
        {pill && <span className={styles.pill} style={{ transform: `translateX(${pill.x}px)`, width: pill.w }} aria-hidden="true" />}
        {filters.map((f, k) => (
          <button key={f.name} type="button" className={styles.chip} aria-pressed={k === filter} onClick={() => pick(k)} disabled={f.count === 0}>
            {f.color && <i className={styles.dot} style={{ background: f.color }} aria-hidden="true" />}{f.name}
            {f.count !== undefined && <span className={styles.count}>{f.count}</span>}
            {f.sep && <span className={styles.sep} aria-hidden="true" />}
          </button>
        ))}
      </div>

      <div className={styles.stage} ref={host} tabIndex={0} onKeyDown={onKey}
        role="group" aria-roledescription={layout === 'row' ? 'colonnade' : 'turntable'} aria-label={`${name}. ${items[front.i].title} is chosen. Left and right arrows move, Enter opens.`}>
        <div className={styles.labels} ref={labels} aria-hidden="true" />
        <div className={styles.caption} aria-live="polite">
          {cap.prev >= 0 && <Caption key={`o${cap.n}`} it={items[cap.prev]} i={cap.prev} dir={cap.dir} out />}
          <Caption key={`f${cap.n}`} it={items[cap.i]} i={cap.i} dir={cap.dir} />
        </div>
        <NoteLink href={items[cap.i].href} note={cap.i} className={styles.open}>Read the story <span aria-hidden="true">→</span></NoteLink>
        <p className={styles.hint} aria-hidden="true">{layout === 'row' ? 'Click a pillar to choose it' : 'Drag to turn · click a pillar to bring it forward'}</p>
      </div>

      <ol className={styles.index}>
        {items.map((it, i) => (
          <li key={it.slug} data-dim={active && !active.includes(i) ? '' : undefined} data-front={i === front.i ? '' : undefined}>
            <NoteLink href={it.href} note={i} onPointerEnter={() => scene.current?.bringForward(i)} onFocus={() => scene.current?.bringForward(i)}>
              <span className={styles.n}>{String(i + 1).padStart(2, '0')}</span>{it.title}
            </NoteLink>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Caption({ it, i, dir, out }: { it: TurntableItem; i: number; dir: number; out?: boolean }) {
  return (
    <div className={`${styles.slide} ${out ? styles.out : ''}`} style={{ '--dir': dir } as React.CSSProperties} aria-hidden={out || undefined}>
      <div className="eyebrow"><i className={styles.dot} style={{ background: it.color }} />{String(i + 1).padStart(2, '0')} · {it.eyebrow}</div>
      <h2 className={styles.title}>{it.title}</h2>
      <p className={styles.org}>{it.org}</p>
      <p className={styles.num}><b>{it.num}</b> {it.cap}</p>
    </div>
  )
}
