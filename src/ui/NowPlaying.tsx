'use client'
import Link from 'next/link'
import { useSyncExternalStore } from 'react'
import { piano } from './piano'
import { levels, musicOn } from './sound'
import styles from './topbar.module.css'

const subscribeHymn = (cb: () => void) => piano.onHymn(cb)

/** A small turning record and the record's name, while one is playing: the way to the Song School from anywhere. */
export function NowPlaying() {
  const on = useSyncExternalStore(levels.subscribe, musicOn, () => false)
  const record = useSyncExternalStore(subscribeHymn, piano.hymn, () => null)
  if (!on || !record) return null
  return (
    <Link href="/song-school" data-pop className={styles.now} aria-label={`Now playing: ${record.title}. Open the Song School`}>
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" className={styles.disc}>
        <circle cx="8" cy="8" r="7" fill="var(--text)" />
        <circle cx="8" cy="8" r="4.6" fill="none" stroke="var(--paper)" strokeOpacity=".25" strokeWidth=".6" />
        <circle cx="8" cy="8" r="2.4" fill={record.colour} />
        <rect x="7.6" y="3" width=".8" height="2" fill="var(--paper)" />
      </svg>
      <span className={styles.nowTitle}>{record.title}</span>
    </Link>
  )
}
