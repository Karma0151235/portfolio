'use client'
import { useEffect, useRef, useState } from 'react'
import type { Outcome } from '@/content/types'
import { useReducedMotion } from './useReducedMotion'
import styles from './outcomes.module.css'

const fmt = (o: Outcome, v: number | string) => `${o.prefix ?? ''}${v}${o.suffix ?? ''}`

function Value({ o, animate }: { o: Outcome; animate: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const numeric = typeof o.value === 'number'
  const start = numeric ? (o.from ?? 0) : o.value
  // server HTML and no-JS readers get the real value; the count-up resets it on the client
  const [shown, setShown] = useState<number | string>(o.value)

  useEffect(() => {
    if (!animate || !numeric || !ref.current || typeof IntersectionObserver === 'undefined') { setShown(o.value); return }
    const el = ref.current
    setShown(start)
    let raf = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const t0 = performance.now(), from = o.from ?? 0, to = o.value as number
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / 700), eased = 1 - Math.pow(1 - k, 3)
        setShown(Math.round(from + (to - from) * eased))
        if (k < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }, { threshold: 0.6 })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [animate, numeric, o, start])

  return <div ref={ref} className={styles.num}>{fmt(o, shown)}</div>
}

export function Outcomes({ items }: { items: Outcome[] }) {
  const reduced = useReducedMotion()
  return (
    <div className={styles.grid} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map((o, i) => (
        <div key={i} className={styles.cell}>
          <Value o={o} animate={!reduced} />
          <div className={styles.cap}>{o.caption}</div>
        </div>
      ))}
    </div>
  )
}
