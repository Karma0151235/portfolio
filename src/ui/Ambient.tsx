'use client'
import { useEffect } from 'react'
import { piano } from './piano'
import { existingAudio, levels, musicOn, sound, unlockAudio } from './sound'

const GESTURES = ['pointerdown', 'pointerup', 'click', 'touchend', 'keydown'] as const

/**
 * Plays the record while sound is on, the needle is down, the music is above silence and the tab is visible. Mounted once, so it carries across pages.
 * Browsers hold audio until the visitor interacts, so nothing is created before a gesture, and every gesture
 * retries until the browser lets audio run (Safari accepts some gestures and not others).
 */
export function Ambient() {
  useEffect(() => {
    let watched: AudioContext | null = null
    const sync = () => {
      const ac = existingAudio()
      if (ac && ac !== watched) { watched = ac; ac.addEventListener('statechange', sync) }
      if (musicOn() && !document.hidden && ac) piano.start()
      else piano.stop()
      // listen for a gesture whenever audio is held: at first, and again whenever the browser suspends or
      // interrupts it later (Safari does on app switches, sleep and calls), so the music always comes back
      if (ac?.state === 'running') GESTURES.forEach((g) => window.removeEventListener(g, wake, true))
      else GESTURES.forEach((g) => window.addEventListener(g, wake, true))
      if (ac && ac.state !== 'running' && sound.enabled() && !document.hidden) void ac.resume().catch(() => {})
    }
    const wake = () => { if (sound.enabled()) { unlockAudio(); sync() } }
    sync()
    const off = levels.subscribe(sync) // sound on/off, the needle, and the levels
    document.addEventListener('visibilitychange', sync)
    return () => {
      off(); piano.stop()
      watched?.removeEventListener('statechange', sync)
      document.removeEventListener('visibilitychange', sync)
      GESTURES.forEach((g) => window.removeEventListener(g, wake, true))
    }
  }, [])
  return null
}
