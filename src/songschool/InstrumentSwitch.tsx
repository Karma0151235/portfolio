'use client'
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type KeyboardEvent } from 'react'
import { INSTRUMENTS, type InstrumentId } from '@/ui/instruments'
import { piano } from '@/ui/piano'
import { sound } from '@/ui/sound'
import styles from './songschool.module.css'

/** each instrument as a few pen strokes, 24 units square */
const GLYPHS: Record<InstrumentId, string[]> = {
  piano: ['M4 5 H20 V19 H4 Z', 'M9.3 19 V5 M14.7 19 V5', 'M7.6 5 V13 H11 V5 M13 5 V13 H16.4 V5'],
  harp: ['M6 21 V3', 'M6 3 C 11 2 13 6 15 8 C 17 10 19 9 20 9', 'M20 9 L7 21', 'M10 3.5 V17.4 M14 7 V13.8'],
  organ: ['M3 18 H21 V21 H3 Z', 'M5 18 V11 H8 V18 M10.5 18 V5 H13.5 V18 M16 18 V11 H19 V18', 'M5.8 16 L6.5 15 L7.2 16 M11.3 16 L12 15 L12.7 16 M16.8 16 L17.5 15 L18.2 16'],
}

const subscribeBand = (cb: () => void) => piano.onBand(cb)

/**
 * Which instrument plays the record: three small glyphs. Choosing one sketches it in with the pen, the way the
 * site's figures draw themselves, and a pen stroke slides under it; it nudges with each note of the tune.
 */
export function InstrumentSwitch() {
  const band = useSyncExternalStore(subscribeBand, piano.band, () => 'piano' as InstrumentId)
  const row = useRef<HTMLDivElement>(null)
  const line = useRef<SVGPathElement>(null)
  const btns = useRef<Partial<Record<InstrumentId, HTMLButtonElement | null>>>({})
  const first = useRef(true)

  // the underline: a pen stroke that starts a little early and overshoots, redrawn under the choice
  useLayoutEffect(() => {
    const b = btns.current[band], p = line.current, r = row.current
    if (!b || !p || !r) return
    const x0 = b.offsetLeft + 6, x1 = b.offsetLeft + b.offsetWidth - 6
    p.setAttribute('d', `M${x0 - 3} 5.6 C ${x0 + 18} 4.2, ${x1 - 18} 4.6, ${x1 + 5} 3.8`)
    const L = p.getTotalLength?.() ?? 0
    if (first.current || !p.animate) { first.current = false; return }
    p.animate([{ strokeDasharray: `${L}`, strokeDashoffset: `${L}` }, { strokeDasharray: `${L}`, strokeDashoffset: '0' }],
      { duration: 450, easing: 'cubic-bezier(.23,1,.32,1)' })
  }, [band])

  // the chosen glyph moves with the tune
  useEffect(() => piano.onNote((melody) => {
    const b = btns.current[piano.band()]
    if (!melody || !b) return
    b.classList.remove(styles.hit); void b.offsetWidth; b.classList.add(styles.hit)
  }), [])

  const choose = (id: InstrumentId, i: number) => {
    if (id === piano.band()) return
    piano.setBand(id)
    sound.note(i + 2, 'open')
  }
  const keys = (e: KeyboardEvent) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!d) return
    e.preventDefault()
    const i = (INSTRUMENTS.findIndex((x) => x.id === band) + d + INSTRUMENTS.length) % INSTRUMENTS.length
    choose(INSTRUMENTS[i].id, i)
    btns.current[INSTRUMENTS[i].id]?.focus()
  }

  return (
    <div className={styles.switch} ref={row} role="radiogroup" aria-label="Instrument playing the record" onKeyDown={keys}>
      {INSTRUMENTS.map((ins, i) => {
        const on = ins.id === band
        return (
          <button key={ins.id} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} title={ins.how}
            ref={(el) => { btns.current[ins.id] = el }} className={`${styles.ins} ${on ? styles.insOn : ''}`} onClick={() => choose(ins.id, i)}>
            <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.glyph}>
              {/* keyed by the choice, so choosing remounts the strokes and they draw themselves in again */}
              <g key={on ? 'on' : 'off'}>{GLYPHS[ins.id].map((d) => <path key={d} d={d} pathLength={1} />)}</g>
            </svg>
            {ins.name.toLowerCase()}
          </button>
        )
      })}
      <svg className={styles.underline} aria-hidden="true"><path ref={line} /></svg>
    </div>
  )
}
