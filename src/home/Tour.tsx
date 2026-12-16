'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { grow } from '@/pop/pop'
import { sound } from '@/ui/sound'
import { useReducedMotion } from '@/ui/useReducedMotion'
import styles from './tour.module.css'

/**
 * The one-minute tour: a film of the site (captured from it, see video/), behind a small link on the plan.
 * Nothing downloads until the player opens and the film plays; the site's own sound steps aside while it does.
 */
export function TourLink() {
  const [open, setOpen] = useState(false)
  const reduced = useReducedMotion()
  const opener = useRef<HTMLButtonElement>(null)
  const closer = useRef<HTMLButtonElement>(null)
  const player = useRef<HTMLDivElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)
  const hushed = useRef(false)

  const show = () => {
    hushed.current = sound.enabled()
    if (hushed.current) sound.set(false)
    setOpen(true)
  }
  // the player grows out of the Tour button, and shrinks back into it
  useLayoutEffect(() => {
    if (!open || !player.current || !opener.current) return
    void grow(player.current, opener.current)
    backdrop.current?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' })
  }, [open])
  const closing = useRef(false)
  const hide = async () => {
    if (closing.current) return
    closing.current = true
    if (player.current && opener.current) {
      backdrop.current?.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-in', fill: 'both' })
      await grow(player.current, opener.current, { reverse: true, ms: 420 })
    }
    closing.current = false
    setOpen(false)
    if (hushed.current) { sound.set(true); hushed.current = false }
    opener.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    closer.current?.focus()
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); hide() } }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open])

  return (
    <>
      <button ref={opener} type="button" className={styles.link} onClick={show} aria-label="Watch the tour, one minute">
        <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 1.5v7l6-3.5z" /></svg>
        Tour <span className={styles.len}>1 min</span>
      </button>
      {open && createPortal(
        <div ref={backdrop} className={styles.backdrop} onClick={(e) => { if (e.target === e.currentTarget) hide() }}>
          <div ref={player} className={styles.player} role="dialog" aria-modal="true" aria-label="The tour">
            <div className={styles.head}>
              <span className={styles.title}>The tour · one minute</span>
              <button ref={closer} type="button" className={styles.x} aria-label="Close" onClick={hide}>
                <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 1l8 8M9 1L1 9" /></svg>
              </button>
            </div>
            {/* the click that opened the player is the gesture that lets the film play with sound */}
            <video className={styles.video} src="/tour/tour.mp4" poster="/tour/poster.jpg" preload="none" controls playsInline autoPlay={!reduced} />
            <p className={styles.credit}>Music: “Baldachin” by Lee Rosevere (CC BY 4.0)</p>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
