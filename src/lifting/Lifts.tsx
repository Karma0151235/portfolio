'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AS_OF, CLIPS, LIFT_NAMES } from '@/content/lifting'
import { sound } from '@/ui/sound'
import { prefersReducedMotion } from '@/ui/useReducedMotion'
import { Chart, type ChartSpec } from './Chart'
import { Chips } from './Chips'
import { Clips } from './Clips'
import { day, LOG, monthOf } from './log'
import { Numbers } from './Numbers'
import { Panel } from './Panel'
import { REST, RIGS, tempo } from './rigs'
import type { Lift } from './types'
import styles from './lifting.module.css'

const REP = 4.6 // seconds

/** One lift's card. Its figure lifts while the pointer is on it, finishes the rep it is in, and rests. */
function Card({ lift, onOpen }: { lift: Lift; onOpen: (from: HTMLButtonElement) => void }) {
  const fig = useRef<SVGGElement>(null), raf = useRef(0), want = useRef(false)
  const rig = RIGS[lift.k], still = rig(tempo(REST))
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const start = () => {
    if (prefersReducedMotion()) return
    want.current = true
    if (raf.current) return
    let p = REST, last = performance.now()
    const step = (now: number) => {
      const next = p + Math.min(0.033, (now - last) / 1000) / REP; last = now
      const home = p < REST + 1 && next >= REST + 1
      p = home ? next - 1 : next
      const f = rig(tempo(home && !want.current ? REST : p % 1)), c = fig.current?.children
      if (c) [f.thin, f.body, f.ink, f.solid].forEach((d, i) => c[i].setAttribute('d', d))
      raf.current = home && !want.current ? 0 : requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }
  const stop = () => { want.current = false }
  return (
    <button type="button" className={styles.card} aria-haspopup="dialog" onClick={(e) => { stop(); onOpen(e.currentTarget) }}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') start() }} onPointerLeave={stop} onBlur={stop}
      onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) start() }}>
      <svg viewBox="0 0 200 160" className={styles.figure} aria-hidden="true">
        <g ref={fig}><path className={styles.thin} d={still.thin} /><path className={styles.fill} d={still.body} /><path d={still.ink} /><path className={styles.fill} d={still.solid} /></g>
      </svg>
      <strong>{LIFT_NAMES[lift.k]}</strong>
      <span><b>{lift.top[0]} kg</b> × {lift.top[1]}</span>
    </button>
  )
}

function History({ lift }: { lift: Lift }) {
  // an estimated max means something for the big four; the rest just show what was on the bar
  const big = ['squat', 'bench', 'sumo', 'conv'].includes(lift.k)
  const [view, setView] = useState(0)
  const estimate = big && view === 0
  const spec = useMemo<ChartSpec>(() => {
    const of = (m: Lift['m'][number]) => (estimate ? m[2] : m[1]), name = estimate ? 'Estimated max' : 'Heaviest set'
    const months = lift.m.filter((m) => of(m) > 0), best = months.reduce((a, b) => (of(b) > of(a) ? b : a))
    return {
      from: '2023-05-01', to: AS_OF, label: `${name}, kilograms, best of each month`, alt: `${LIFT_NAMES[lift.k]}: ${name.toLowerCase()} by month, highest ${of(best)} in ${monthOf(best[0])}`,
      points: months.map((m) => ({ x: `${m[0]}-15`, y: of(m), red: m === best, say: m === best ? `${of(m)} kg` : undefined, tip: <><b>{of(m)} kg</b> · {m[3]} sets<br />{monthOf(m[0])}</> })),
      bars: { label: 'Working sets per month', items: lift.m.map((m) => ({ x: `${m[0]}-15`, y: m[3] })) },
    }
  }, [lift, estimate])
  return (
    <>
      {big ? <Chips names={['Estimated max', 'Heaviest']} at={view} onPick={setView} label="Choose a measure" /> : <div className={styles.gap} />}
      <Chart key={view} spec={spec} />
      {big && <p className={styles.key}>Estimated max comes from the best set of eight reps or fewer that month, using the Epley formula.</p>}
      <Numbers head={['Month', ...(big ? ['Est. max'] : []), 'Heaviest', 'Sets']} rows={lift.m.map((m) => [monthOf(m[0]), ...(big ? [m[2]] : []), m[1], m[3]]).reverse()} />
    </>
  )
}

export function Lifts() {
  const [open, setOpen] = useState<Lift | null>(null)
  const from = useRef<HTMLButtonElement>(null)
  return (
    <>
      <ul className={styles.cards}>
        {LOG.lifts.map((l, i) => <li key={l.k}><Card lift={l} onOpen={(el) => { from.current = el; sound.note(i, 'open'); setOpen(l) }} /></li>)}
      </ul>
      {open && (
        <Panel from={() => from.current} onClose={() => { setOpen(null); from.current?.focus({ preventScroll: true }) }} title={LIFT_NAMES[open.k]}
          eyebrow={`${open.days} sessions · ${open.sets.toLocaleString('en')} working sets`}>
          <p className={styles.best}>Best: {open.top[0]} kg × {open.top[1]}, {day(open.top[2])}</p>
          {CLIPS[open.k] && <Clips clips={CLIPS[open.k]!} />}
          <History lift={open} />
        </Panel>
      )}
    </>
  )
}
