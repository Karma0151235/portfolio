'use client'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Balance } from './Balance'
import { sound } from './sound'
import styles from './chrome.module.css'

/**
 * The sound chip on every page: the chip mutes and unmutes everything; the caret beside it opens the levels,
 * drawn as a balance (music on one end, sound effects on the other, the pivot's height the master).
 */
export function SoundToggle() {
  const on = useSyncExternalStore((cb) => sound.subscribe(cb), sound.enabled, () => false)
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc) }
  }, [open])

  return (
    <div className={styles.sound} ref={box}>
      <button type="button" className={`${styles.chip} press`} aria-pressed={on} onClick={() => sound.set(!on)}>
        sound: {on ? 'on' : 'off'}
      </button>
      <button type="button" className={`${styles.chip} ${styles.caret} press`} aria-label="Sound levels" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 10 6" width="10" height="6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>
      </button>
      {open && (
        <div className={styles.levels} role="group" aria-label="Sound levels">
          <Balance onLeave={() => setOpen(false)} />
        </div>
      )}
    </div>
  )
}
