import Link from 'next/link'
import { Logo } from '@/ui/Logo'
import { NoteLink } from '@/ui/NoteLink'
import type { Story } from '@/content/types'
import { SketchStage } from '@/sketch/SketchStage'
import { Outcomes } from '@/ui/Outcomes'
import { TopBar } from '@/ui/TopBar'
import { ProductBlock } from './ProductBlock'
import { StorySteps } from './StorySteps'
import styles from './story.module.css'

type Props = { story: Story; total: number; prev?: Story; next?: Story }

const roomOf = (s: Story) => (s.kind === 'experience' ? 'Experience' : 'Projects')

export function StoryPage({ story, total, prev, next }: Props) {
  const room = roomOf(story), base = `/${story.kind}`
  const seed = story.slug.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  return (
    <SketchStage>
      <TopBar room={room} page={story.title} roomHref={`/${story.kind}`} />
      <main id="main" className={styles.main}>
        <header className={styles.head}>
          {story.logo?.length ? <div className={styles.watermark} data-count={story.logo.length} data-ink-piece="" aria-hidden="true">{story.logo.map((l) => <span key={l}><Logo id={l} decorative strokeWidth={0.8} /></span>)}</div> : null}
          <div className="eyebrow">{room} · {story.index} / {String(total).padStart(2, '0')} · {story.dates ?? story.event}</div>
          <h1 className={styles.title}>{story.title}</h1>
          {story.term && <p className={styles.term}><span className="tag">{story.term}</span></p>}
          <p className={styles.org}>{story.org}</p>
          <p className={styles.lede}>{story.lede.text} <span className="red">{story.lede.highlight}</span></p>
        </header>

        <StorySteps steps={story.steps} id={story.slug} seed={seed} />

        <section className={styles.outcome} aria-label="Outcome">
          <div className="eyebrow red">The outcome</div>
          <Outcomes items={story.outcomes} />
        </section>

        {story.kind === 'projects' && <ProductBlock story={story} />}

        {/* a reader the story won over gets somewhere to go before the previous and next */}
        <section className={styles.talk} aria-label="Get in touch">
          <p>Questions about this one? I&rsquo;m happy to talk it through.</p>
          <div className={styles.talkLinks}>
            <Link href="/contact" className={styles.talkCta}>Get in touch <span aria-hidden="true">→</span></Link>
            <Link href="/resume" className={styles.talkSet}>Résumé</Link>
          </div>
        </section>

        <nav className={styles.nav} aria-label="More stories">
          <NoteLink href={base} note={0} kind="back" className={styles.back}>← all {room.toLowerCase()}</NoteLink>
          <div className={styles.pn}>
            {prev && <Link href={`${base}/${prev.slug}`} data-slide="prev" className={styles.card}><span className="eyebrow">← previous</span>{prev.title}</Link>}
            {next && <Link href={`${base}/${next.slug}`} data-slide="next" className={styles.card}><span className="eyebrow">next →</span>{next.title}</Link>}
          </div>
        </nav>
      </main>
    </SketchStage>
  )
}
