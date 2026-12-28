import type { CSSProperties } from 'react'
import { CLIPS } from '@/content/lifting'
import { Clips } from './Clips'
import type { Main, Session, Sessions, SetRow } from './types'
import styles from './lifting.module.css'

const CODES: Record<string, string> = {
  'Squat (Barbell)': 'SQ', 'Bench Press (Barbell)': 'BP', 'Sumo Deadlift': 'SDL', 'Deadlift (Barbell)': 'DL', 'Larsen Press (Barbell)': 'LP', 'Straight Leg Deadlift': 'SLDL',
  'Romanian Deadlift (Barbell)': 'RDL', 'Romanian Deadlift (Dumbbell)': 'RDL·D', 'Bench Press (Dumbbell)': 'BP·D', 'Incline Bench Press (Dumbbell)': 'IBP·D',
}
const KIT: Record<string, string> = { Cable: '·C', Machine: '·M', Dumbbell: '·D', Barbell: '·B', Smith: '·S' }
/** an exercise as its initials, and what it is done with: Triceps Pushdown (Cable) → TP·C */
export const codeOf = (name: string) => CODES[name]
  ?? name.replace(/\(.*?\)/g, '').split(/[\s-]+/).filter(Boolean).map((w) => w[0].toUpperCase()).join('') + (KIT[/\((\w+)/.exec(name)?.[1] ?? ''] ?? '')

/** the same set done again is written once, with a count */
export function group(sets: SetRow[]): { set: SetRow; times: number }[] {
  const out: { set: SetRow; times: number }[] = []
  for (const s of sets) {
    const l = out.at(-1)
    if (l && l.set[0] === s[0] && l.set[1] === s[1] && l.set[3] === s[3] && (l.set[2] === 1) === (s[2] === 1)) l.times++
    else out.push({ set: s, times: 1 })
  }
  return out
}
const LIFT: Record<Main, string> = { s: 'squat', b: 'bench', d: 'deadlift' }
const MAIN: Record<string, Main> = { 'Squat (Barbell)': 's', 'Bench Press (Barbell)': 'b', 'Sumo Deadlift': 'd', 'Deadlift (Barbell)': 'd' }
const clips = Object.values(CLIPS).flat()

/** One day's log, in shorthand: a bar for every set, then each exercise as a line of kilograms × reps × sets. */
export function SessionSheet({ session: s, data }: { session: Session; data: Sessions }) {
  const kind = (name: string, b: SetRow) => (b[2] === 1 ? 'warm' : s.pr.some((p) => p[0] === MAIN[name] && p[1] === b[0]) ? 'record' : undefined)
  const span = (b: SetRow) => Math.max(3, Math.min(15, b[1])), film = clips.filter((c) => c.day === s.day)
  return (
    <>
      <p className={styles.facts}>
        {s.pr.length > 0 && <b className="red">Record: {s.pr.map((p) => `${LIFT[p[0]]} ${p[1]} kg`).join(', ')}. </b>}
        {s.n} working sets, {s.min < 300 ? `${Math.floor(s.min / 60)}h ${String(s.min % 60).padStart(2, '0')}m` : 'timer left on'}
      </p>
      {film.length > 0 && <Clips clips={film} />}
      <div className={styles.strip} aria-hidden="true">
        {s.x.map(([x, sets], i) => (
          <div key={i} style={{ flex: sets.reduce((n, b) => n + span(b), 0) }}>
            {sets.map((b, k) => <i key={k} data-kind={kind(data.names[x], b)} style={{ flex: span(b), height: `${Math.max(6, data.max[x] ? (b[0] / data.max[x]) * 100 : 30)}%`, '--d': `${(0.2 + i * 0.05 + k * 0.012).toFixed(2)}s` } as CSSProperties} />)}
          </div>
        ))}
      </div>
      <dl className={styles.code}>
        {s.x.map(([x, sets], i) => (
          <div key={i}>
            <dt>{codeOf(data.names[x])}</dt>
            <dd>
              {group(sets).map(({ set: b, times }, k) => <span key={k}>{k > 0 && ' · '}<span data-kind={kind(data.names[x], b)}>{b[3] ? `${b[3]}s` : `${b[0] ? `${b[0]}×` : ''}${b[1]}`}{times > 1 && `×${times}`}</span></span>)}
              <small>{data.names[x]}</small>
            </dd>
          </div>
        ))}
      </dl>
      <p className={styles.key}>Read it as kilograms × reps × sets. Faint sets are warm-ups{s.pr.length > 0 && ', red is a record'}. In the bars, taller is closer to my best on that exercise and wider is more reps.</p>
    </>
  )
}
