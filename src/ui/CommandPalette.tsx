'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { allStories, site } from '@/content'
import { sound } from './sound'
import styles from './palette.module.css'

type Entry = { id: string; label: string; hint: string; run(go: (href: string) => void): void }

function entries(): Entry[] {
  const nav = (href: string) => (go: (h: string) => void) => go(href)
  const rooms: [string, string][] = [['Plan', '/'], ['Experience', '/experience'], ['Projects', '/projects'], ['Education', '/education'], ['Treasury', '/treasury'], ['Song School', '/song-school'], ['Tracing Floor', '/tracing-floor'], ['Lifting Yard', '/lifting-yard'], ['Chess Parlour', '/chess'], ['Almonry (PDF editor)', '/almonry'], ['Drawing set', '/drawings'], ['Contact', '/contact'], ['Repository', '/repository']]
  const out: Entry[] = [
    ...rooms.map(([l, h]) => ({ id: h, label: l, hint: 'room', run: nav(h) })),
    ...allStories.map((s) => ({ id: `/${s.kind}/${s.slug}`, label: s.title, hint: s.org.split(' · ')[0], run: nav(`/${s.kind}/${s.slug}`) })),
    { id: 'sound', label: 'Toggle sound', hint: 'setting', run: () => sound.set(!sound.enabled()) },
  ]
  out.push({ id: '/resume', label: 'Résumé', hint: 'sheet', run: nav('/resume') })
  if (site.resume) out.push({ id: 'resume-pdf', label: 'Résumé (PDF)', hint: 'download', run: () => window.open(site.resume!, '_blank') })
  if (site.email) out.push({ id: 'email', label: 'Copy email', hint: site.email, run: () => void navigator.clipboard?.writeText(site.email!) })
  return out
}

/** ⌘K / Ctrl+K. Deliberately instant: no open/close animation, it's used dozens of times. */
export function CommandPalette() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const all = useMemo(() => entries(), [])
  const list = all.filter((e) => e.label.toLowerCase().includes(q.trim().toLowerCase()))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o); setQ(''); setI(0) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => { if (open) input.current?.focus() }, [open])

  if (!open) return null
  const choose = (e?: Entry) => { if (!e) return; setOpen(false); e.run((h) => router.push(h)) }
  return (
    <div className={styles.scrim} onMouseDown={() => setOpen(false)}>
      <div role="dialog" aria-modal="true" aria-label="Go to" className={styles.box} onMouseDown={(e) => e.stopPropagation()}>
        <input
          ref={input} role="combobox" aria-expanded="true" aria-controls="pal-list" aria-activedescendant={list[i] ? `pal-${i}` : undefined}
          className={styles.input} placeholder="Go to a room, a story, or a setting…" value={q}
          onChange={(e) => { setQ(e.target.value); setI(0) }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') { e.preventDefault(); setOpen(false) }
            else if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(list.length - 1, x + 1)) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)) }
            else if (e.key === 'Enter') { e.preventDefault(); choose(list[i]) }
          }}
        />
        <ul id="pal-list" role="listbox" className={styles.list}>
          {list.map((e, k) => (
            <li key={e.id} id={`pal-${k}`} role="option" aria-selected={k === i} className={styles.opt}
              onMouseMove={() => setI(k)} onClick={() => choose(e)}>
              <span>{e.label}</span><span className={styles.hint}>{e.hint}</span>
            </li>
          ))}
          {!list.length && <li className={styles.empty}>Nothing on the plan matches.</li>}
        </ul>
      </div>
    </div>
  )
}
