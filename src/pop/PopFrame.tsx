'use client'
import { usePathname } from 'next/navigation'
import { useLayoutEffect, useRef, useState } from 'react'
import { takePop } from './pop'
import styles from './pop.module.css'

const OPEN_MS = 720

/**
 * Every page sits in this frame. Arriving from the plan, the page opens out of the room's floor like a card lifted
 * off the model: it starts clipped to the floor, already rendered, and grows to the full screen over the plan's still,
 * which dims behind it. Any other arrival is untouched.
 */
export function PopFrame({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const frame = useRef<HTMLDivElement>(null)
  const [shot, setShot] = useState<string | null>(null)
  useLayoutEffect(() => {
    const p = takePop(), el = frame.current
    if (!p || !el) return
    setShot(p.shot ?? '')
    const [t, r, b, l] = p.rect.map((v) => Math.max(0, v))
    const a = el.animate(
      [{ clipPath: `inset(${t}px ${r}px ${b}px ${l}px round 10px)` }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }],
      { duration: OPEN_MS, easing: 'cubic-bezier(.32, .72, 0, 1)' },
    )
    a.onfinish = a.oncancel = () => { setShot(null); if (p.shot) URL.revokeObjectURL(p.shot) }
    return () => a.cancel()
  }, [path])
  return (
    <>
      {shot !== null && (
        <div className={styles.behind} aria-hidden="true" style={{ animationDuration: `${OPEN_MS}ms` }}>
          {/* a blob still of the plan, shown for under a second: not a content image for next/image */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {shot && <img src={shot} alt="" />}
        </div>
      )}
      <div ref={frame} className={styles.frame} data-popping={shot !== null || undefined}>{children}</div>
    </>
  )
}
