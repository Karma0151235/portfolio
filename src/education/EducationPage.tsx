import { education } from '@/content'
import type { Outcome } from '@/content/types'
import { LOGOS } from '@/logos'
import { Outcomes } from '@/ui/Outcomes'
import s from '@/story/story.module.css'
import { Strata } from './Strata'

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
        ties={education.map((e) => (e.ties ?? []).map((id) => LOGOS[id]))}
      />

      <section className={s.outcome} aria-label="Outcome">
        <div className="eyebrow red">The outcome</div>
        <Outcomes items={OUTCOMES} />
      </section>
    </>
  )
}
