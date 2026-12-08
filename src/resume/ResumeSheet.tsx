'use client'
import { startTransition, useState, ViewTransition, type ReactNode } from 'react'
import type { Block, Line } from './parse'
import { sound } from '@/ui/sound'
import styles from './resume.module.css'

type Face = 'drawing' | 'source'

const runs = (l: Line) => l.map((r, k) => (r.bold ? <b key={k}>{r.text}</b> : <span key={k}>{r.text}</span>))

/** the source face: commands in ink, comments and braces quiet; nothing else is styled */
function tex(src: string): ReactNode[] {
  return src.split('\n').map((line, n) => {
    const out: ReactNode[] = []
    const re = /(\\[a-zA-Z@]+|\\.|%.*$|[{}[\]])/g
    let at = 0
    for (let m; (m = re.exec(line)); at = m.index + m[0].length) {
      if (m.index > at) out.push(line.slice(at, m.index))
      const t = m[0]
      out.push(<span key={m.index} className={t.startsWith('%') ? styles.cm : /^[{}[\]]$/.test(t) ? styles.br : /^\\[a-zA-Z@]/.test(t) ? styles.cmd : undefined}>{t}</span>)
    }
    if (at < line.length) out.push(line.slice(at))
    return <span key={n} className={styles.ln}>{out}{'\n'}</span>
  })
}

function Typeset({ b }: { b: Block }) {
  switch (b.kind) {
    case 'preamble': return null
    case 'header': return (
      <header className={styles.head}>
        <h2 className={styles.name}>{b.name}</h2>
        <p className={styles.contact}>
          {b.items.map((it, k) => (
            <span key={k}>{k > 0 && <span className={styles.bar} aria-hidden="true">|</span>}
              {it.href ? <a href={it.href} target={it.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">{it.text}</a> : it.text}</span>
          ))}
        </p>
      </header>
    )
    case 'section': return <h3 className={styles.section}>{b.title}</h3>
    case 'entry': return (
      <div className={styles.entry}>
        <p className={styles.title}>{runs(b.title)}</p>
        <p className={styles.when}>{b.when}</p>
        {b.bullets.length > 0 && <ul className={styles.bullets}>{b.bullets.map((l, k) => <li key={k}>{runs(l)}</li>)}</ul>}
      </div>
    )
    case 'text': return <div className={styles.text}>{b.lines.map((l, k) => <p key={k}>{runs(l)}</p>)}</div>
  }
}

/**
 * The résumé as one drawing sheet with two faces: the typeset page, and the exact source that sets it.
 * Each block morphs between its faces in place (a named ViewTransition per block), so a reader sees which
 * lines of source make which lines of type.
 */
export function ResumeSheet({ blocks, pdf }: { blocks: Block[]; pdf: string }) {
  const [face, setFace] = useState<Face>('drawing')
  const flip = (f: Face) => { if (f === face) return; sound.note(f === 'source' ? 4 : 2, 'open'); startTransition(() => setFace(f)) }
  /** the source line each block starts on */
  const starts = blocks.reduce<number[]>((acc, b, i) => [...acc, i ? acc[i - 1] + blocks[i - 1].src.split('\n').length : 1], [])

  return (
    <section className={styles.sheet} aria-label="Résumé" data-face={face}>
      <div className={styles.bar0}>
        <span className="mono">SHEET R-01 · CURRICULUM VITAE</span>
        <div className={styles.faces} role="group" aria-label="Show the sheet as">
          {(['drawing', 'source'] as Face[]).map((f) => (
            <button key={f} type="button" aria-pressed={face === f} className={styles.face} onClick={() => flip(f)}>{f}</button>
          ))}
        </div>
        <a className={styles.pdf} href={pdf} download>PDF ↓</a>
      </div>
      <div className={styles.paper}>
        {blocks.map((b, i) => {
          const at = starts[i]
          if (face === 'drawing' && b.kind === 'preamble') return null
          return (
            <ViewTransition key={i} name={`resume-${i}`} update="resume" default="none">
              <div className={styles.block} data-kind={b.kind}>
                <span className={styles.gutter} aria-hidden="true">{at}</span>
                {face === 'drawing' ? <Typeset b={b} /> : b.kind === 'preamble' ? (
                  <details className={styles.pre}>
                    <summary className="mono">% preamble · {b.src.split('\n').length} lines of packages and layout</summary>
                    <pre className={styles.src}>{tex(b.src)}</pre>
                  </details>
                ) : <pre className={styles.src}>{tex(b.src)}</pre>}
              </div>
            </ViewTransition>
          )
        })}
      </div>
      <p className={`mono ${styles.stamp}`}>typeset · pdfTeX 1.40 · Charter 10pt · letter</p>
    </section>
  )
}
