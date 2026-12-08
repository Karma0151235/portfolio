'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { RoomId } from '@/home/plan'
import { useReducedMotion } from '@/ui/useReducedMotion'
import { ask, type Entry, type Reply } from './search'
import styles from './verger.module.css'

/** ==vermilion== and **bold**, revealed `shown` characters at a time so the answer writes itself out */
function Written({ text, shown }: { text: string; shown: number }) {
  const parts = text.split(/(\*\*[^*]+\*\*|==[^=]+==)/g).filter(Boolean).map((p) => {
    const mark = p.startsWith('**') ? 'b' : p.startsWith('==') ? 'red' : null
    return { mark, body: mark ? p.slice(2, -2) : p }
  })
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((n, p) => n + p.body.length, 0))
  const total = starts.length ? starts.at(-1)! + parts.at(-1)!.body.length : 0
  return (
    <>
      {parts.map(({ mark, body }, i) => {
        const out = body.slice(0, Math.max(0, shown - starts[i]))
        if (!out) return null
        return mark === 'b' ? <b key={i}>{out}</b> : mark === 'red' ? <span key={i} className="red">{out}</span> : <span key={i}>{out}</span>
      })}
      {shown < total && <span className={styles.caret} aria-hidden="true" />}
    </>
  )
}
const lengthOf = (text: string) => text.replace(/\*\*|==/g, '').length

export function Verger({ index, onLight, onGo }: {
  index: Entry[]
  /** lift these rooms on the model while the answer stands */
  onLight(rooms: RoomId[]): void
  /** follow a citation: the plan flies into a room when it can */
  onGo(href: string, e: React.MouseEvent): void
}) {
  const reduced = useReducedMotion()
  const [q, setQ] = useState('')
  const [asked, setAsked] = useState<{ q: string; r: Reply } | null>(null)
  const [shown, setShown] = useState(0)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!asked || reduced) return
    const total = lengthOf(asked.r.answer)
    let n = 0
    const t = setInterval(() => { n = Math.min(total, n + 3); setShown(n); if (n >= total) clearInterval(t) }, 16)
    return () => clearInterval(t)
  }, [asked, reduced])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const text = q.trim()
    if (!text) return
    const r = ask(index, text)
    setShown(reduced ? lengthOf(r.answer) : 0); setAsked({ q: text, r }); setQ(''); onLight(r.rooms)
  }
  const close = () => { setAsked(null); onLight([]) }
  const done = asked && shown >= lengthOf(asked.r.answer)

  return (
    <div className={styles.verger} onKeyDown={(e) => { if (e.key === 'Escape' && asked) { close(); input.current?.focus() } }}>
      {asked && (
        <section className={styles.answer} aria-label="The verger's answer">
          <header className={styles.who}>
            <Crozier />The verger
            <button type="button" className={styles.x} onClick={close} aria-label="Close the answer">×</button>
          </header>
          <p className={styles.q}>{asked.q}</p>
          <p className={styles.a} aria-live="polite"><Written text={asked.r.answer} shown={shown} /></p>
          {asked.r.known && (
            <div className={`${styles.cites} ${done ? styles.citesOn : ''}`}>
              {asked.r.entries.map((e, i) => (
                <Link key={e.id} href={e.href} className={i === 0 ? styles.go : styles.cite} onClick={(ev) => onGo(e.href, ev)}>
                  {i === 0 ? `take me there · ${e.cite}` : e.cite} →
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
      <form className={styles.ask} onSubmit={submit} role="search">
        <Crozier />
        <label htmlFor="verger" className="sr-only">Ask the verger about Stephen&apos;s work</label>
        <input ref={input} id="verger" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask the verger about his work…" autoComplete="off" enterKeyHint="search" maxLength={160} />
        <button type="submit" disabled={!q.trim()}>ask</button>
      </form>
    </div>
  )
}

/** the verger's staff: the mark of the guide who knows the building */
function Crozier() {
  return (
    <svg className={styles.mark} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 15V6.5M8 6.5c0-2.6 1.4-4.5 3.4-4.5 1.6 0 2.6 1.1 2.6 2.4 0 1.2-.9 2.1-2 2.1-.9 0-1.5-.6-1.5-1.3" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M6 15h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}
