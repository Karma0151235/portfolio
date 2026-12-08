'use client'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { site } from '@/content/site'
import { subscribeNever, webGLServerSnapshot, webGLSnapshot } from '@/sketch/hasWebGL'
import { SoundToggle } from '@/ui/SoundToggle'
import { useReducedMotion } from '@/ui/useReducedMotion'
import { PlanFallback } from './PlanFallback'
import { ROOMS, type RoomId } from './plan'
import styles from './home.module.css'

const Model = dynamic(() => import('./Model'), { ssr: false })

/** the room we came back from (?from=), read once per visit to the plan: the URL is tidied straight after */
let fromCache: RoomId | null | undefined
function readFrom(): RoomId | null {
  if (fromCache === undefined) {
    const f = new URLSearchParams(window.location.search).get('from')
    fromCache = f && ROOMS.some((r) => r.id === f) ? (f as RoomId) : null
  }
  return fromCache
}

export function Home() {
  const reduced = useReducedMotion()
  const glOk = useSyncExternalStore(subscribeNever, webGLSnapshot, webGLServerSnapshot)
  const [failed, setFailed] = useState(false)
  const gl = failed ? false : glOk
  const from = useSyncExternalStore(subscribeNever, readFrom, () => null)
  const [flying, setFlying] = useState(false)
  const enter = useRef<((id: RoomId) => boolean) | null>(null)

  useEffect(() => {
    if (fromCache) window.history.replaceState(null, '', '/')
    return () => { fromCache = undefined } // the next visit to the plan reads its own ?from=
  }, [])

  const go = (id: RoomId) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || !enter.current) return
    e.preventDefault(); enter.current(id)
  }

  return (
    <main id="main" className={`${styles.home} ${flying ? styles.flying : ''}`}>
      {gl === true && <Model reduced={reduced} from={from} onFlying={setFlying} bindEnter={(fn) => { enter.current = fn }} onFail={() => { enter.current = null; setFailed(true) }} />}
      {gl === false && <div className={styles.fallbackWrap}><PlanFallback /></div>}
      <div className={styles.copy}>
        <div className="eyebrow">{site.name} · Kuala Lumpur</div>
        <h1>{site.headline}</h1>
        <p>I turn a business problem into a working product, and measure what it changed.</p>
      </div>
      <nav className={styles.nav} aria-label="Rooms">
        {ROOMS.filter((r) => !r.hidden && !r.aside).sort((a, b) => a.index.localeCompare(b.index)).map((r) => (
          <Link key={r.id} href={r.href} onClick={go(r.id)}>{r.label.toLowerCase()}</Link>
        ))}
      </nav>
      <div className={styles.corner}><SoundToggle /></div>
      {gl && <div className={styles.cap}>MODEL 1:500 · CARD &amp; INK<br />drag to turn · click a room to enter · ⌘K</div>}
    </main>
  )
}
