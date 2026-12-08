'use client'
import { useSyncExternalStore, type KeyboardEvent } from 'react'
import { lid } from '@/ui/sound'
import styles from './songschool.module.css'

/**
 * The lid's reading, under the deck. With a mouse or finger you lift the lid itself; this is the same control
 * for the keyboard and screen readers (arrows open and close it, Home closes it), and it says what the lid does.
 */
export function LidReadout() {
  const v = useSyncExternalStore(lid.subscribe, lid.shown, () => 0)
  const pct = Math.round(v * 100)
  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowUp: 0.1, ArrowRight: 0.1, ArrowDown: -0.1, ArrowLeft: -0.1, PageUp: 0.25, PageDown: -0.25 }[e.key]
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : step === undefined ? undefined : v + step
    if (next === undefined) return
    e.preventDefault()
    lid.set(next)
  }
  return (
    <div
      className={styles.lid} role="slider" tabIndex={0} aria-label="Music volume (the turntable's lid)"
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={pct ? `lid ${pct}% open` : 'lid closed, music silent'}
      onKeyDown={onKey}
    >
      <span className={styles.lidBar} aria-hidden="true"><span style={{ transform: `scaleX(${v})` }} /></span>
      <span>{pct ? `lid · ${pct}% open` : 'lid · closed'}</span>
      <span className={styles.hint}>{pct ? 'lift or lower the lid to set the volume' : 'lift the lid to let the music out'}</span>
    </div>
  )
}
