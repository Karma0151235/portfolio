'use client'
import { useMemo, useState } from 'react'
import { AS_OF, CLIPS, EXPERIMENTS } from '@/content/lifting'
import { sound } from '@/ui/sound'
import { Chart, type ChartSpec } from './Chart'
import { Chips } from './Chips'
import { Clips } from './Clips'
import { day, LOG } from './log'
import { Numbers } from './Numbers'
import styles from './lifting.module.css'

// the block under way is left out: it would read as a drop
const blocks = LOG.blocks.slice(0, -1)
const START = '2024-04-20'

type Experiment = { name: string; text: string; chart: () => ChartSpec; head: string[]; rows: () => (string | number)[][]; key?: string; clip?: boolean }
const ALL: Experiment[] = [
  {
    ...EXPERIMENTS.wrist,
    chart: () => ({
      from: START, to: AS_OF, under: true, label: 'Estimated bench max, kilograms, per block', alt: 'Estimated bench press max for each training block, with barbell and dumbbell pressing sets',
      band: { a: '2026-03-06', b: '2026-07-04', label: 'wrist' },
      points: blocks.map((b) => ({ x: b.d, y: b.e, red: b.m === 31, say: b.m === 31 ? '120 kg' : undefined, tip: <><b>{b.e} kg</b> · {b.bench} barbell, {b.db} dumbbell sets<br />Block {b.m}, {day(b.d, 'short')}</> })),
      bars: { label: 'Pressing sets per block', key: ['Barbell', 'Dumbbell'], items: blocks.map((b) => ({ x: b.d, y: b.bench, y2: b.db })) },
    }),
    head: ['Block', 'Starts', 'Est. max', 'Barbell sets', 'Dumbbell sets'], rows: () => blocks.map((b) => [b.m, day(b.d, 'short'), b.e, b.bench, b.db]).reverse(),
  },
  {
    ...EXPERIMENTS.days,
    chart: () => ({
      from: START, to: AS_OF, min: 0, label: 'Working sets per session, average per block', alt: 'Working sets per session and per week for each training block',
      band: { a: '2026-04-27', b: AS_OF, label: 'three days' },
      points: blocks.map((b) => ({ x: b.d, y: +(b.sets / b.n).toFixed(1), tip: <><b>{(b.sets / b.n).toFixed(1)} sets a session</b><br />{Math.round(b.sets / b.weeks)} a week · block {b.m}</> })),
      bars: { label: 'Working sets per week', items: blocks.map((b) => ({ x: b.d, y: Math.round(b.sets / b.weeks) })) },
    }),
    head: ['Block', 'Starts', 'Sets a session', 'Sets a week'], rows: () => blocks.map((b) => [b.m, day(b.d, 'short'), (b.sets / b.n).toFixed(1), Math.round(b.sets / b.weeks)]).reverse(),
  },
  {
    ...EXPERIMENTS.again,
    chart: () => ({
      from: '2023-05-01', to: AS_OF, scatter: true, label: 'Heaviest squat set each session, kilograms', alt: 'Heaviest squat set in every session',
      points: LOG.sq.map(([d, kg, n, on]) => ({ x: d, y: kg, faint: !on, red: kg === 190, say: kg === 190 ? '190 kg' : undefined, tip: <><b>{kg} kg × {n}</b><br />{day(d, 'short')}</> })),
    }),
    head: ['Date', 'Kilograms', 'Reps'], rows: () => LOG.sq.filter((q) => q[1] >= 180).map((q) => [day(q[0], 'short'), q[1], q[2]]).reverse(),
    key: 'Solid dots are the days I squatted 180.',
  },
  {
    ...EXPERIMENTS.four, clip: true,
    chart: () => {
      const top = Math.max(...LOG.dl.map((q) => q[3])), best: { x: string; y: number }[] = []
      for (const [x, y] of LOG.dl) if (y > (best.at(-1)?.y ?? 0)) best.push({ x, y })
      return {
        from: '2023-09-20', to: AS_OF, scatter: true, label: 'Sumo deadlift, kilograms', alt: 'What each sumo deadlift session suggests as a max, against the heaviest pulled',
        steps: { points: best, label: 'most I’ve pulled' },
        points: LOG.dl.map(([d, kg, n, e]) => ({ x: d, y: e, faint: true, red: e === top, say: e === top ? '238 kg?' : undefined, tip: <><b>about {Math.round(e)} kg</b> from {kg} × {n}<br />{day(d, 'short')}</> })),
      }
    },
    head: ['Date', 'Set', 'Suggests'], rows: () => LOG.dl.map((q) => [day(q[0], 'short'), `${q[1]} × ${q[2]}`, Math.round(q[3])]).reverse(),
    key: 'Each dot is what one session’s best set suggests. The line is what I’ve lifted.',
  },
]

/** Four things tried, one at a time: what was changed, what the log shows, and what it can't say. */
export function Experiments() {
  const [at, setAt] = useState(0)
  const x = ALL[at], spec = useMemo(() => ALL[at].chart(), [at])
  return (
    <>
      <Chips names={ALL.map((e) => e.name)} at={at} label="Choose an experiment" onPick={(i) => { if (i !== at) { sound.note(i, 'open'); setAt(i) } }} />
      <div key={at} className={styles.swap}>
        <p className={styles.tried}>{x.text}</p>
        <Chart spec={spec} />
        {x.key && <p className={styles.key}>{x.key}</p>}
        {x.clip && <Clips clips={CLIPS.sumo!.slice(0, 1)} />}
        <Numbers head={x.head} rows={x.rows()} />
      </div>
    </>
  )
}
