'use client'
import { useSyncExternalStore } from 'react'
import { sound } from './sound'
import styles from './chrome.module.css'

export function SoundToggle() {
  const on = useSyncExternalStore((cb) => sound.subscribe(cb), sound.enabled, () => false)
  return (
    <button type="button" className={`${styles.chip} press`} aria-pressed={on} onClick={() => sound.set(!on)}>
      sound: {on ? 'on' : 'off'}
    </button>
  )
}
