import { education } from '@/content/education'
import type { LogoDef } from '@/logos'
import s from '@/story/story.module.css'
import { LogoMark } from '@/ui/LogoMark'
import styles from './education.module.css'
import { Ties } from './Ties'

/** Education without WebGL: one numbered section per school, each logo sketching itself in as it is reached. */
export function Sections({ logos, ties }: { logos: LogoDef[][]; ties: LogoDef[][] }) {
  return (
    <>
      {education.map((e, i) => (
        <section key={e.id} data-school={e.id} className={`${s.row} ${styles.row}`} aria-labelledby={`edu-${e.id}`}>
          <div className={s.copy}>
            <div className={s.badge} data-step-badge>{i + 1}</div>
            <div className={`eyebrow ${styles.dates}`}>{e.dates}</div>
            <h2 id={`edu-${e.id}`} className={s.h2}>{e.school}</h2>
            <p className={styles.cred}>{e.credential}</p>
            <ul className={styles.points}>{e.points.map((p) => <li key={p}>{p}</li>)}</ul>
            <Ties e={e} />
          </div>
          <div className={styles.plate} data-count={logos[i].length}>
            {logos[i].length
              ? [...logos[i], ...ties[i]].map((l) => <div key={l.name} className={styles.mark}><LogoMark logo={l} draw="scroll" strokeWidth={1.3} /></div>)
              : <div className={styles.mono} aria-hidden="true">{e.school.split(/\s+/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join('')}</div>}
            <span className={styles.sheet} aria-hidden="true">E-{String(i + 1).padStart(2, '0')}</span>
          </div>
        </section>
      ))}
    </>
  )
}
