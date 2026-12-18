'use client'
import { useRef, useSyncExternalStore } from 'react'
import { spreadTheme, spreading } from '@/theme/spread'
import { sound } from './sound'
import { theme, type Theme } from './theme'
import styles from './chrome.module.css'

/** the knob's travel, px: where it comes to rest is where the ink wells out */
export const KNOB_TRAVEL = 22
/** the knob slides first; the ink leaves it as it lands */
const LAND_MS = 240

/**
 * Dark mode, beside the sound chip on every page: a small switch whose knob carries a moon (a sun when dark). Its
 * look follows <html data-theme> in CSS, so it is right before the page is interactive. Flipping it slides the knob
 * across, and the new look spreads out of it as ink (theme/spread.ts).
 */
export function ThemeToggle({ onFlip = spreadTheme }: { onFlip?: (next: Theme, knobCentre: [number, number]) => unknown }) {
  const t = useSyncExternalStore(theme.subscribe, theme.get, () => 'light' as Theme)
  const btn = useRef<HTMLButtonElement>(null)
  const flip = () => {
    const b = btn.current
    if (!b || spreading() || b.dataset.going) return
    const next: Theme = theme.get() === 'dark' ? 'light' : 'dark'
    const k = b.querySelector('span')!.getBoundingClientRect()
    const centre: [number, number] = [k.x + k.width / 2 + (next === 'dark' ? KNOB_TRAVEL : -KNOB_TRAVEL), k.y + k.height / 2]
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    b.dataset.going = next // the knob slides now; the theme follows with the ink
    setTimeout(() => {
      b.dataset.squash = ''
      setTimeout(() => { delete b.dataset.squash }, 160)
      sound.ink()
      void Promise.resolve(onFlip(next, centre)).finally(() => { delete b.dataset.going })
    }, reduced ? 0 : LAND_MS)
  }
  return (
    <button ref={btn} type="button" role="switch" aria-checked={t === 'dark'} aria-label="Dark mode" className={styles.theme} onClick={flip}>
      <span className={styles.knob} aria-hidden="true">
        <svg className={styles.moon} viewBox="0 0 12 12" width="12" height="12"><path d="M8.6 7.9A4.2 4.2 0 0 1 4.1 3.4a4.2 4.2 0 0 1 .6-2.2 4.8 4.8 0 1 0 6.1 6.1 4.2 4.2 0 0 1-2.2.6z" fill="currentColor" /></svg>
        <svg className={styles.sun} viewBox="0 0 12 12" width="12" height="12"><circle cx="6" cy="6" r="2.3" fill="currentColor" /><path d="M6 .8v1.6M6 9.6v1.6M.8 6h1.6M9.6 6h1.6M2.3 2.3l1.1 1.1M8.6 8.6l1.1 1.1M2.3 9.7l1.1-1.1M8.6 3.4l1.1-1.1" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" /></svg>
      </span>
    </button>
  )
}
