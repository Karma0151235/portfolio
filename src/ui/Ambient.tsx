'use client'
import { useEffect } from 'react'
import { piano } from './piano'
import { audio, sound } from './sound'

/** Plays the background piano while sound is on and the tab is visible. Mounted once, so it carries across pages. */
export function Ambient() {
  useEffect(() => {
    const sync = () => { if (sound.enabled() && !document.hidden) piano.start(); else piano.stop() }
    // a returning visitor with sound on: browsers hold audio until the first gesture, so resume then
    const wake = () => { if (sound.enabled() && typeof AudioContext !== 'undefined') void audio().resume() }
    sync()
    const off = sound.subscribe(sync)
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('pointerdown', wake, { once: true })
    window.addEventListener('keydown', wake, { once: true })
    return () => {
      off(); piano.stop()
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('pointerdown', wake); window.removeEventListener('keydown', wake)
    }
  }, [])
  return null
}
