import { education } from '@/content'
import type { Outcome } from '@/content/types'
import { Logo } from '@/ui/Logo'
import { LOGOS } from '@/logos'
import { Outcomes } from '@/ui/Outcomes'
import s from '@/story/story.module.css'
import styles from './education.module.css'
import { Strata } from './Strata'
import { Ties } from './Ties'

const OUTCOMES: Outcome[] = [
  { value: '3.71', caption: 'CGPA, First Class Honours' },
  { value: 48, prefix: 'RM', suffix: 'k', caption: 'academic merit scholarships' },
  { value: '1%', caption: 'admission rate at 42' },
  { value: '3.85', caption: 'GPA, first semester at UM' },
]

/** Education: header, the layers (or, without WebGL, one numbered section per school), outcomes. */
export function EducationPage() {
  return (
    <>
      <header className={s.head}>
        <div className="eyebrow">Education · 2018 – 2028</div>
        <h1 className={s.title}>Foundations</h1>
        <p className={s.org}>Computer science, theology and statistics</p>
      </header>

      <Strata
        logos={education.map((e) => (e.logo ?? []).map((id) => LOGOS[id]))}
        marks={education.map((e) => [
          ...(e.logo ?? []).map((l) => <Logo key={l} id={l} strokeWidth={0.7} />),
          ...(e.ties ?? []).map((l) => <Logo key={l} id={l} strokeWidth={0.35} className={styles.tie} />),
        ])}
        fallback={<>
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
            <div className={styles.plate} data-count={e.logo?.length ?? 0}>
              {e.logo?.length
                ? [...e.logo, ...(e.ties ?? [])].map((l) => <div key={l} className={styles.mark}><Logo id={l} draw="scroll" strokeWidth={1.3} /></div>)
                : <div className={styles.mono} aria-hidden="true">{e.school.split(/\s+/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join('')}</div>}
              <span className={styles.sheet} aria-hidden="true">E-{String(i + 1).padStart(2, '0')}</span>
            </div>
          </section>
        ))}
      </>} />

      <section className={s.outcome} aria-label="Outcome">
        <div className="eyebrow red">The outcome</div>
        <Outcomes items={OUTCOMES} />
      </section>
    </>
  )
}
