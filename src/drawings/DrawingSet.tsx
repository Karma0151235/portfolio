import type { ReactNode } from 'react'
import { education, experience, recognition, site, work } from '@/content'
import type { Outcome, Story } from '@/content/types'
import { planBox, ROOMS, roomBBox, type RoomId } from '@/home/plan'
import { Logo } from '@/ui/Logo'
import { RichText } from '@/ui/RichText'
import styles from './drawings.module.css'

/**
 * The portfolio as a drawing set: A3 landscape sheets, each with a border and a title block, numbered the way an
 * architect's set is (A-0 general, A-1 roles, A-2 projects, A-3 and up the rest). The same markup is the page on
 * screen and the PDF in print.
 */

/** the set as a PDF, made from this page by scripts/drawings.mjs */
export const PDF = '/stephen-tee-drawing-set.pdf'

const host = site.url.replace(/^https?:\/\//, '')
const issued = new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
const fmt = (o: Outcome) => `${o.prefix ?? ''}${o.value}${o.suffix ?? ''}`

type SheetMeta = { no: string; title: string; path: string }
const STORY_SHEETS = (stories: Story[], series: number) =>
  stories.map((s, i) => ({ no: `A-${series}${String(i + 1).padStart(2, '0')}`, title: s.title, path: `/${s.kind}/${s.slug}`, story: s }))

const roles = STORY_SHEETS(experience, 1)
const projects = STORY_SHEETS(work, 2)
const OTHER: SheetMeta[] = [
  { no: 'A-301', title: 'Recognition', path: '/treasury' },
  { no: 'A-401', title: 'Education', path: '/education' },
]
const COVER: SheetMeta = { no: 'A-000', title: 'Cover and index', path: '/' }
export const SHEETS: SheetMeta[] = [COVER, ...roles, ...projects, ...OTHER]

function TitleBlock({ meta, kind }: { meta: SheetMeta; kind?: string }) {
  return (
    <div className={styles.tb}>
      <div className={styles.tbRow}><span>Project</span><b>{site.name} · Portfolio</b></div>
      <div className={styles.tbRow}><span>Sheet</span><b>{meta.title}</b>{kind && <em>{kind}</em>}</div>
      <div className={styles.tbGrid}>
        <div><span>Drawn</span><b>S. Tee</b></div>
        <div><span>Scale</span><b>NTS</b></div>
        <div><span>Issued</span><b>{issued}</b></div>
      </div>
      <div className={styles.tbRow}><span>Live</span><b className={styles.url}>{host}{meta.path === '/' ? '' : meta.path}</b></div>
      <div className={styles.tbNo}><span>Sheet no.</span><b>{meta.no}</b><small>of {SHEETS.length}</small></div>
    </div>
  )
}

/** the key plan: the whole building small and unlabelled, with the room this sheet belongs to shaded */
function KeyPlan({ room }: { room?: RoomId }) {
  return (
    <figure className={styles.key}>
      <svg viewBox={planBox(3)} aria-hidden="true">
        {ROOMS.map((r) => {
          const [x, y, w, h] = roomBBox(r), on = r.id === room
          const cls = on ? styles.keyOn : r.hidden ? styles.keyHidden : undefined
          return r.oct ? <circle key={r.id} className={cls} cx={r.oct[0]} cy={r.oct[1]} r={r.oct[2]} />
            : r.apse ? <path key={r.id} className={cls} d={`M${x},${y} h${r.rect![2]} a${h / 2},${h / 2} 0 0 1 0,${h} h${-r.rect![2]} z`} />
            : <rect key={r.id} className={cls} x={x} y={y} width={w} height={h} />
        })}
      </svg>
      <figcaption>Key plan{room ? ` · ${ROOMS.find((r) => r.id === room)?.label}` : ''}</figcaption>
    </figure>
  )
}

function Sheet({ meta, kind, side, room, children }: { meta: SheetMeta; kind?: string; side?: ReactNode; room?: RoomId; children: ReactNode }) {
  return (
    <section className={styles.sheet} aria-label={`Sheet ${meta.no}: ${meta.title}`}>
      <div className={styles.frame}>
        <div className={styles.main}>{children}</div>
        <aside className={styles.side}>
          <div className={styles.art}>{side}</div>
          <KeyPlan room={room} />
          <TitleBlock meta={meta} kind={kind} />
        </aside>
      </div>
    </section>
  )
}

function StorySheet({ meta, story }: { meta: SheetMeta; story: Story }) {
  return (
    <Sheet meta={meta} kind={story.term ?? (story.kind === 'projects' ? 'Project' : undefined)} room={story.kind}
      side={story.logo?.length ? <div className={styles.logos}>{story.logo.map((l) => <Logo key={l} id={l} decorative />)}</div> : <span className={styles.initial}>{story.title[0]}</span>}>
      <div className={styles.eyebrow}>{story.kind === 'experience' ? 'Experience' : 'Projects'} · {story.dates ?? story.event}</div>
      <h2 className={styles.title}>{story.title}{story.term && <span className={styles.tag}>{story.term}</span>}</h2>
      <p className={styles.org}>{story.org}</p>
      <p className={styles.lede}>{story.lede.text} <span className={styles.red}>{story.lede.highlight}</span></p>
      <ol className={styles.steps}>
        {story.steps.map((st, i) => (
          <li key={i}>
            <span className={styles.badge}>{i + 1}</span>
            <h3>{st.heading}</h3>
            <p><RichText text={st.body} /></p>
            <small>Fig. {i + 1} · {st.figure.caption}</small>
          </li>
        ))}
      </ol>
      <dl className={styles.outcomes}>
        {story.outcomes.slice(0, 4).map((o) => <div key={o.caption}><dt>{fmt(o)}</dt><dd>{o.caption}</dd></div>)}
      </dl>
    </Sheet>
  )
}

export function DrawingSet() {
  return (
    <div className={styles.set}>
      <Sheet meta={COVER} side={<div className={styles.coverMark}>S·T</div>}>
        <div className={styles.eyebrow}>Drawing set · {SHEETS.length} sheets · A3</div>
        <h2 className={styles.coverTitle}>{site.name}</h2>
        <p className={styles.coverHead}>From the business case to the build.</p>
        <p className={styles.lede}>I turn a business problem into a working product, and measure what it changed.</p>
        <table className={styles.index}>
          <thead><tr><th>Sheet</th><th>Title</th><th>Live at</th></tr></thead>
          <tbody>
            {SHEETS.map((s) => <tr key={s.no}><td>{s.no}</td><td>{s.title}</td><td>{host}{s.path === '/' ? '' : s.path}</td></tr>)}
          </tbody>
        </table>
        <p className={styles.contact}>{site.email} · linkedin.com/in/stephen-tee-9297182a0 · {host}</p>
      </Sheet>

      {[...roles, ...projects].map(({ story, ...meta }) => <StorySheet key={meta.no} meta={meta} story={story} />)}

      <Sheet meta={OTHER[0]} room="treasury" side={<div className={styles.logos}>{['figma', 'accenture', 'oliverwyman'].map((l) => <Logo key={l} id={l as never} decorative />)}</div>}>
        <div className={styles.eyebrow}>Recognition · placings and selections</div>
        <h2 className={styles.title}>Recognition</h2>
        <table className={styles.awards}>
          <tbody>
            {recognition.map((a) => (
              <tr key={a.slug}>
                <td className={styles.rank}>{a.rank}</td>
                <td><b>{a.title}</b><span>{a.blurb}</span></td>
                <td className={styles.date}>{a.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Sheet>

      <Sheet meta={OTHER[1]} room="education" side={<div className={styles.logos}>{education.flatMap((e) => e.logo ?? []).slice(0, 4).map((l) => <Logo key={l} id={l} decorative />)}</div>}>
        <div className={styles.eyebrow}>Education · foundations</div>
        <h2 className={styles.title}>Education</h2>
        <ol className={styles.strata}>
          {[...education].reverse().map((e) => (
            <li key={e.id}>
              <div className={styles.date}>{e.dates}</div>
              <div><b>{e.school}</b><em>{e.credential}</em>
                <ul>{e.points.map((p) => <li key={p}>{p}</li>)}</ul>
              </div>
            </li>
          ))}
        </ol>
      </Sheet>
    </div>
  )
}
