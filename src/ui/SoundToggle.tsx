'use client'
import { useEffect, useState } from 'react'
import { sound } from './sound'
import styles from './chrome.module.css'

export function SoundToggle() {
  const [on, setOn] = useState(false)
  useEffect(() => { setOn(sound.enabled()); return sound.subscribe(setOn) }, [])
  return (
    <button type="button" className={`${styles.chip} press`} aria-pressed={on} onClick={() => sound.set(!on)}>
      sound: {on ? 'on' : 'off'}
    </button>
  )
}
