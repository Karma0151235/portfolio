'use client'
import { useEffect, useRef, useState } from 'react'
import type { Outcome } from '@/content/types'
import { useReducedMotion } from './useReducedMotion'
import styles from './outcomes.module.css'

const fmt = (o: Outcome, v: number | string) => `${o.prefix ?? ''}${v}${o.suffix ?? ''}`
const STAGGER = 140

/** A figure: numbers count up on an ease-out curve, words ("CFTO", "Live") are drawn in from the left. */
function Value({ o, i, animate }: { o: Outcome; i: number; animate: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const numeric = typeof o.value === 'number'
  // server HTML and no-JS readers get the real value; the count-up resets it on the client
  const [shown, setShown] = useState<number | string>(o.value)

  useEffect(() => {
    if (!animate || !numeric || !ref.current || typeof IntersectionObserver === 'undefined') { setShown(o.value); return }
    const el = ref.current
    const from = o.from ?? 0, to = o.value as number
    setShown(from)
    let raf = 0, timer = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      timer = window.setTimeout(() => {
        const t0 = performance.now()
        const step = () => {
          const k = Math.min(1, (performance.now() - t0) / 900), eased = 1 - Math.pow(1 - k, 4)
          setShown(Math.round(from + (to - from) * eased))
          if (k < 1) raf = requestAnimationFrame(step)
        }
        raf = requestAnimationFrame(step)
      }, i * STAGGER)
    }, { threshold: 0.5 })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(raf); clearTimeout(timer) }
  }, [animate, numeric, o, i])

  return <div ref={ref} className={styles.num} data-word={numeric ? undefined : ''}>{fmt(o, shown)}</div>
}

/**
 * The outcome as a drawing's title block: a ruled frame, one numbered cell per figure. When it comes into view the
 * cells are inked one after another: the rule under each figure draws across, numbers count up, words are revealed.
 */
export function Outcomes({ items }: { items: Outcome[] }) {
  const reduced = useReducedMotion()
  const grid = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = grid.current
    if (!el || reduced || typeof IntersectionObserver === 'undefined') { el?.setAttribute('data-in', ''); return }
    el.setAttribute('data-wait', '')
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); el.setAttribute('data-in', '') } }, { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [reduced])
  return (
    <div ref={grid} className={styles.grid} style={{ '--n': items.length } as React.CSSProperties}>
      {items.map((o, i) => (
        <div key={i} className={styles.cell} style={{ '--i': i } as React.CSSProperties}>
          <span className={styles.ref} aria-hidden="true">O-{String(i + 1).padStart(2, '0')}</span>
          <Value o={o} i={i} animate={!reduced} />
          <i className={styles.rule} aria-hidden="true" />
          <div className={styles.cap}>{o.caption}</div>
        </div>
      ))}
    </div>
  )
}
