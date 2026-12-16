'use client'
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import { insetsOf, popTo } from '@/pop/pop'
import type { LogoDef } from '@/logos'
import { VERTICALS, VERTICAL_NAMES, type Vertical } from '@/content/verticals'
import { subscribeNever, webGLServerSnapshot, webGLSnapshot } from '@/sketch/hasWebGL'
import { NoteLink } from '@/ui/NoteLink'
import { sound } from '@/ui/sound'
import { useReducedMotion } from '@/ui/useReducedMotion'
import type { Turntable as Scene } from './turntableScene'
import styles from './turntable.module.css'

export type TurntableItem = {
  slug: string; href: string; title: string; org: string
  num: string; cap: string
  vertical: Vertical; publicGood: boolean
  logos: LogoDef[]
}

type Filter = { name: string; color?: string; ids: number[] | null }

/**
 * The Projects room: the projects stand as card pillars on a turntable. The chips sort them by vertical
 * (each vertical washes its pillars in one colour) or by the public-good thread, which cuts across verticals.
 * The index under it is the plain list of links, for keyboards, screen readers and anyone who'd rather click.
 */
export function Turntable({ items, fallback }: { items: TurntableItem[]; fallback: React.ReactNode }) {
  const gl = useSyncExternalStore(subscribeNever, webGLSnapshot, webGLServerSnapshot)
  const reduced = useReducedMotion()
  const router = useRouter()
  const host = useRef<HTMLDivElement>(null)
  // a pillar opens its story out of the front of the ring, where the chosen pillar stands
  const openAt = (i: number) => {
    const r = host.current?.getBoundingClientRect()
    if (!r) { router.push(items[i].href); return }
    const w = r.width * 0.16, h = r.height * 0.62, cx = r.left + r.width / 2, top = r.top + r.height * 0.2
    popTo(router.push, items[i].href, insetsOf({ top, bottom: top + h, left: cx - w / 2, right: cx + w / 2 }))
  }
  const labels = useRef<HTMLDivElement>(null)
  const scene = useRef<Scene | null>(null)
  // the pillar facing you, and the one it replaced (its caption slides out the other way)
  const [cap, setCap] = useState<{ i: number; dir: number; n: number; prev: number }>({ i: 0, dir: 1, n: 0, prev: -1 })
  const front = cap
  const [filter, setFilter] = useState(0)

  const filters: Filter[] = [
    { name: 'All', ids: null },
    ...VERTICAL_NAMES.filter((v) => items.some((it) => it.vertical === v)).map((v) => ({
      name: v, color: VERTICALS[v], ids: items.flatMap((it, i) => (it.vertical === v ? [i] : [])),
    })),
    { name: 'Public good', ids: items.flatMap((it, i) => (it.publicGood ? [i] : [])) },
  ]

  useEffect(() => {
    if (!gl || !host.current || !labels.current) return
    let gone = false
    import('./turntableScene').then(({ createTurntable }) => {
      if (gone || !host.current || !labels.current) return
      scene.current = createTurntable({
        host: host.current, labels: labels.current, reduced,
        pillars: items.map((it) => ({ title: it.title, color: VERTICALS[it.vertical], logos: it.logos })),
        onFront: (i, dir) => setCap((c) => (c.i === i ? c : { i, dir, n: c.n + 1, prev: c.i })),
        onHover: () => {},
        onOpen: (i) => { sound.note(i, 'open'); openAt(i) },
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

  const pick = (k: number) => { setFilter(k); scene.current?.select(filters[k].ids) }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); scene.current?.step(1) }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); scene.current?.step(-1) }
    else if (e.key === 'Enter') { e.preventDefault(); sound.note(front.i, 'open'); openAt(front.i) }
  }

  if (gl === false) return <>{fallback}</>

  const active = filters[filter].ids

  return (
    <section className={styles.room} aria-label="Projects">
      <div className={styles.chips} role="toolbar" aria-label="Sort the projects" ref={bar}>
        {pill && <span className={styles.pill} style={{ transform: `translateX(${pill.x}px)`, width: pill.w }} aria-hidden="true" />}
        {filters.map((f, k) => (
          <button key={f.name} type="button" className={styles.chip} aria-pressed={k === filter} onClick={() => pick(k)}>
            {f.color && <i className={styles.dot} style={{ background: f.color }} aria-hidden="true" />}{f.name}
            {k === filters.length - 2 && <span className={styles.sep} aria-hidden="true" />}
          </button>
        ))}
      </div>

      <div className={styles.stage} ref={host} tabIndex={0} onKeyDown={onKey}
        role="group" aria-roledescription="turntable" aria-label={`Projects turntable. ${items[front.i].title} is in front. Left and right arrows turn it, Enter opens.`}>
        <div className={styles.labels} ref={labels} aria-hidden="true" />
        <div className={styles.caption} aria-live="polite">
          {cap.prev >= 0 && <Caption key={`o${cap.n}`} it={items[cap.prev]} i={cap.prev} dir={cap.dir} out />}
          <Caption key={`f${cap.n}`} it={items[cap.i]} i={cap.i} dir={cap.dir} />
        </div>
        <NoteLink href={items[cap.i].href} note={cap.i} className={styles.open}>Read the story <span aria-hidden="true">→</span></NoteLink>
        <p className={styles.hint} aria-hidden="true">Drag to turn · click a pillar to bring it forward</p>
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
      <div className="eyebrow"><i className={styles.dot} style={{ background: VERTICALS[it.vertical] }} />{String(i + 1).padStart(2, '0')} · {it.vertical}{it.publicGood ? ' · Public good' : ''}</div>
      <h2 className={styles.title}>{it.title}</h2>
      <p className={styles.org}>{it.org}</p>
      <p className={styles.num}><b>{it.num}</b> {it.cap}</p>
    </div>
  )
}
