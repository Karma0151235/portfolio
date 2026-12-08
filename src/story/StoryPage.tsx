import Link from 'next/link'
import { ViewTransition } from 'react'
import { Logo } from '@/ui/Logo'
import { NoteLink } from '@/ui/NoteLink'
import type { Story } from '@/content/types'
import { SketchStage } from '@/sketch/SketchStage'
import { Figure } from '@/sketch/Figure'
import { RichText } from '@/ui/RichText'
import { Outcomes } from '@/ui/Outcomes'
import { TopBar } from '@/ui/TopBar'
import { ProductBlock } from './ProductBlock'
import styles from './story.module.css'

type Props = { story: Story; total: number; prev?: Story; next?: Story }

const roomOf = (s: Story) => (s.kind === 'experience' ? 'Experience' : 'Projects')

export function StoryPage({ story, total, prev, next }: Props) {
  const room = roomOf(story), base = `/${story.kind}`
  const seed = story.slug.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  return (
    <SketchStage>
      <TopBar room={room} />
      <main id="main" className={styles.main}>
        <ViewTransition name={`bay-${story.slug}`} share="morph" default="none">
        <header className={styles.head}>
          {story.logo?.length ? <div className={styles.watermark} data-count={story.logo.length} aria-hidden="true">{story.logo.map((l) => <span key={l}><Logo id={l} decorative strokeWidth={1.2} /></span>)}</div> : null}
          <div className="eyebrow">{room} · {story.index} / {String(total).padStart(2, '0')} · {story.dates ?? story.event}</div>
          <h1 className={styles.title}>{story.title}</h1>
          {story.term && <p className={styles.term}><span className="tag">{story.term}</span></p>}
          <p className={styles.org}>{story.org}</p>
          <p className={styles.lede}>{story.lede.text} <span className="red">{story.lede.highlight}</span></p>
        </header>
        </ViewTransition>

        {story.steps.map((step, i) => (
          <section key={i} className={styles.row} aria-labelledby={`${story.slug}-step-${i}`}>
            <div className={styles.copy}>
              <div className={styles.badge} data-step-badge>{i + 1}</div>
              <h2 id={`${story.slug}-step-${i}`} className={styles.h2}>{step.heading}</h2>
              <p className={styles.body}><RichText text={step.body} /></p>
            </div>
            <Figure spec={step.figure} seed={seed + i * 101} n={i + 1} />
          </section>
        ))}

        <section className={styles.outcome} aria-label="Outcome">
          <div className="eyebrow red">The outcome</div>
          <Outcomes items={story.outcomes} />
        </section>

        {story.kind === 'projects' && <ProductBlock story={story} />}

        <nav className={styles.nav} aria-label="More stories">
          <NoteLink href={base} note={0} kind="back" className={styles.back}>← all {room.toLowerCase()}</NoteLink>
          <div className={styles.pn}>
            {prev && <Link href={`${base}/${prev.slug}`} className={styles.card}><span className="eyebrow">← previous</span>{prev.title}</Link>}
            {next && <Link href={`${base}/${next.slug}`} className={styles.card}><span className="eyebrow">next →</span>{next.title}</Link>}
          </div>
        </nav>
      </main>
    </SketchStage>
  )
}
