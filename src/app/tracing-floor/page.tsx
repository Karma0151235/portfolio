import type { Metadata } from 'next'
import { tracing } from '@/content/tracing'
import { Figure } from '@/sketch/Figure'
import { SketchStage } from '@/sketch/SketchStage'
import { RichText } from '@/ui/RichText'
import { NoteLink } from '@/ui/NoteLink'
import { VisitorOutcomes } from '@/visits/counts'
import { TopBar } from '@/ui/TopBar'
import story from '@/story/story.module.css'
import styles from './tracing.module.css'

export const metadata: Metadata = {
  title: 'Tracing Floor',
  description: 'How this site was designed: a list of links that became a floor plan, a sound switch that became a room, a volume slider that became a balance.',
}

export default function TracingFloor() {
  return (
    <SketchStage>
      <TopBar room="Tracing Floor" />
      <main id="main" className={story.main}>
        <header className={story.head}>
          <div className="eyebrow">the tracing floor</div>
          <h1 className={story.title}>Tracing Floor</h1>
          <p className={story.org}>Where a cathedral&apos;s masons drew its plans at full size, on the floor. These are this site&apos;s.</p>
          <p className={story.lede}>{tracing.lede.text} <span className="red">{tracing.lede.highlight}</span></p>
        </header>

        {tracing.steps.map((step, i) => (
          <section key={i} className={story.row} aria-labelledby={`tracing-step-${i}`}>
            <div className={story.copy}>
              <div className={story.badge} data-step-badge>{i + 1}</div>
              <h2 id={`tracing-step-${i}`} className={story.h2}>{step.heading}</h2>
              <p className={story.body}><RichText text={step.body} /></p>
            </div>
            <Figure spec={step.figure} seed={707 + i * 101} n={i + 1} />
          </section>
        ))}

        <section className={story.outcome} aria-label="By the numbers">
          <div className="eyebrow red">By the numbers</div>
          <VisitorOutcomes items={tracing.outcomes} />
        </section>

        <section className={styles.built} aria-labelledby="tracing-built">
          <div className="eyebrow" id="tracing-built">How it&apos;s built</div>
          <dl className={styles.list}>
            {tracing.built.map(([what, why]) => (
              <div key={what} className={styles.item}><dt>{what}</dt><dd>{why}</dd></div>
            ))}
          </dl>
          <p className={styles.source}>
            The source is public: <a href="https://github.com/Karma0151235/portfolio" target="_blank" rel="noreferrer">github.com/Karma0151235/portfolio</a>
          </p>
        </section>

        <nav className={story.nav} aria-label="Back">
          <NoteLink href="/?from=tracingfloor" note={0} kind="back" className={story.back}>← the plan</NoteLink>
        </nav>
      </main>
    </SketchStage>
  )
}
