'use client'
import { createRef, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { Step } from '@/content/types'
import { Figure } from '@/sketch/Figure'
import { RichText } from '@/ui/RichText'
import styles from './story.module.css'

const WIDE = '(min-width: 900px)'
const subscribe = (cb: () => void) => { const m = window.matchMedia?.(WIDE); m?.addEventListener('change', cb); return () => m?.removeEventListener('change', cb) }
const wideNow = () => !!window.matchMedia?.(WIDE).matches

/**
 * A story's steps, told on scroll. On wide screens the words scroll on the left while one window on the right stays
 * put: as each step comes into focus the window glides to its drawing, which builds as you read, and the other steps
 * fall back. On phones each step keeps its drawing above it.
 */
export function StorySteps({ steps, id, seed }: { steps: Step[]; id: string; seed: number }) {
  const wide = useSyncExternalStore(subscribe, wideNow, () => false)
  const rows = useRef<(HTMLElement | null)[]>([])
  // one ref per step for its drawing to follow, made once
  const [tracks] = useState(() => steps.map(() => createRef<HTMLElement>()))
  const win = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)

  useEffect(() => {
    if (!wide) return
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) setActive(rows.current.indexOf((e.target as HTMLElement).parentElement as HTMLElement))
    }, { rootMargin: '-38% 0px -38% 0px' })
    // a step takes the window when its words reach the middle of the screen
    rows.current.forEach((r) => r?.firstElementChild && io.observe(r.firstElementChild))
    return () => io.disconnect()
  }, [wide])

  const copy = (step: Step, i: number) => (
    <div className={styles.copy}>
      <div className={styles.badge} data-step-badge>{i + 1}</div>
      <h2 id={`${id}-step-${i}`} className={styles.h2}>{step.heading}</h2>
      <p className={styles.body}><RichText text={step.body} /></p>
    </div>
  )

  if (!wide) return (
    <>
      {steps.map((step, i) => (
        <section key={i} className={styles.row} aria-labelledby={`${id}-step-${i}`}>
          {copy(step, i)}
          <Figure spec={step.figure} seed={seed + i * 101} n={i + 1} />
        </section>
      ))}
    </>
  )

  return (
    <div className={styles.scrolly}>
      <div className={styles.words}>
        {steps.map((step, i) => (
          <section key={i} ref={(r) => { rows.current[i] = r; (tracks[i] as { current: HTMLElement | null }).current = r }} className={styles.beat}
            data-on={i === active ? '' : undefined} aria-labelledby={`${id}-step-${i}`}>
            {copy(step, i)}
          </section>
        ))}
      </div>
      <div className={styles.pin}>
        <div ref={win} className={styles.window}>
          <div className={styles.reel} style={{ '--at': active } as React.CSSProperties}>
            {steps.map((step, i) => (
              <div key={i} className={styles.frame} data-on={i === active ? '' : undefined}>
                <Figure spec={step.figure} seed={seed + i * 101} n={i + 1} track={tracks[i]} clip={win} className={styles.fig} />
              </div>
            ))}
          </div>
          <ol className={styles.stepper} aria-hidden="true" style={{ '--at': active, '--n': steps.length } as React.CSSProperties}>
            {steps.map((_, i) => <li key={i} data-on={i <= active ? '' : undefined}>{i + 1}</li>)}
            <i />
          </ol>
        </div>
      </div>
    </div>
  )
}
