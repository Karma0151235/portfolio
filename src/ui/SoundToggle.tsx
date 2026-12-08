'use client'
import Link from 'next/link'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { clicks, lid, sound } from './sound'
import styles from './chrome.module.css'

/**
 * The sound chip on every page: the chip switches sound on and off; the caret beside it opens the levels,
 * where the click notes have their own slider (the music's volume is the turntable's lid, in the Song School).
 */
export function SoundToggle() {
  const on = useSyncExternalStore((cb) => sound.subscribe(cb), sound.enabled, () => false)
  const click = useSyncExternalStore(clicks.subscribe, clicks.level, () => 0.3)
  const music = useSyncExternalStore(lid.subscribe, lid.shown, () => 0)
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
          <label className={styles.row}>
            <span>click notes</span>
            <input type="range" min={0} max={1} step={0.05} value={click}
              onChange={(e) => clicks.set(Number(e.target.value))}
              onPointerUp={() => sound.note(3, 'open')} onKeyUp={() => sound.note(3, 'open')}
              aria-valuetext={click ? `${Math.round(click * 100)}%` : 'off'} />
            <span className={styles.val}>{click ? `${Math.round(click * 100)}%` : 'off'}</span>
          </label>
          <div className={styles.row}>
            <span>music</span>
            <Link href="/song-school" className={styles.to} onClick={() => setOpen(false)}>Song School →</Link>
            <span className={styles.val}>{music ? `lid ${Math.round(music * 100)}%` : 'lid shut'}</span>
          </div>
        </div>
      )}
    </div>
  )
}
