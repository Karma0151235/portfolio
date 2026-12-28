'use client'
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { grow } from '@/pop/pop'
import { sound } from '@/ui/sound'
import { useReducedMotion } from '@/ui/useReducedMotion'
import styles from './tour.module.css'
import { roomsSeen } from '@/visits/roomsSeen'

const SEEN = 'pf.tour'
/** rooms opened after which the visitor clearly knows their way, so the tour stops calling */
export const WANDERED = 3
/** how loud the film starts, of 1; the player's own slider takes it from there */
export const VOLUME = 0.4
/** open the tour from anywhere on the plan (the hello's last card does) */
export const openTour = () => window.dispatchEvent(new Event('pf-tour'))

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
  // until the tour has been opened once in this browser, the button sends out rings: start here
  // rings only for someone still finding their way: not once they've watched it, nor once they've opened a few rooms
  const unseen = useSyncExternalStore(() => () => {}, () => { try { return !localStorage.getItem(SEEN) && roomsSeen().length < WANDERED } catch { return false } }, () => false)
  const [opened, setOpened] = useState(false)
  const fresh = unseen && !opened

  // the poster is fetched ahead, so the player never opens onto an empty frame
  useEffect(() => {
    const id = window.setTimeout(() => { const i = new Image(); i.src = '/tour/poster.jpg' }, 2500)
    return () => clearTimeout(id)
  }, [])
  const video = useRef<HTMLVideoElement>(null)
  // the native controls arrive once the player has opened, so it grows as one clean still
  const [ready, setReady] = useState(false)

  const show = () => {
    if (open) return
    try { localStorage.setItem(SEEN, '1') } catch {}
    setOpened(true)
    hushed.current = sound.enabled()
    if (hushed.current) sound.set(false)
    setReady(false); setOpen(true)
  }
  // the player grows out of the Tour button, and shrinks back into it
  useLayoutEffect(() => {
    if (video.current) video.current.volume = VOLUME
    if (!open || !player.current || !opener.current) return
    backdrop.current?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out' })
    // the film starts once the player has finished opening, so loading it never stutters the growth
    void grow(player.current, opener.current, { ms: 500 }).then(() => { setReady(true); if (!reduced) void video.current?.play()?.catch(() => {}) })
  }, [open, reduced])
  const closing = useRef(false)
  const hide = async () => {
    if (closing.current) return
    closing.current = true
    video.current?.pause()
    if (player.current && opener.current) {
      // the page behind is usable again the moment Close is pressed
      if (backdrop.current) backdrop.current.style.pointerEvents = 'none'
      backdrop.current?.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 340, easing: 'ease-out', fill: 'both' })
      await grow(player.current, opener.current, { reverse: true, ms: 380 })
    }
    closing.current = false
    setOpen(false)
    if (hushed.current) { sound.set(true, { quiet: true }); hushed.current = false }
    opener.current?.focus()
  }

  // leaving the page with the film open: the site's sound comes back as it was
  useEffect(() => () => { if (hushed.current) { sound.set(true, { quiet: true }); hushed.current = false } }, [])

  const onAsk = useEffectEvent(() => show())
  useEffect(() => {
    const on = () => onAsk()
    window.addEventListener('pf-tour', on)
    return () => window.removeEventListener('pf-tour', on)
  }, [])

  useEffect(() => {
    if (!open) return
    closer.current?.focus()
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); hide() } }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open])

  return (
    <>
      <button ref={opener} type="button" className={styles.link} data-fresh={fresh || undefined} onClick={show} aria-label="Watch the tour, one minute">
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
            {/* the click that opened the player is the gesture that lets the film play with sound (play() follows it) */}
            <video ref={video} className={styles.video} src="/tour/tour.mp4" poster="/tour/poster.jpg" preload="none" controls={ready} playsInline />
            <p className={styles.credit}>Music: “Reunited” by Kevin MacLeod, incompetech.com (CC BY 4.0)</p>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
