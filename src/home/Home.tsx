'use client'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { site } from '@/content/site'
import { hasWebGL } from '@/sketch/hasWebGL'
import { SoundToggle } from '@/ui/SoundToggle'
import { useReducedMotion } from '@/ui/useReducedMotion'
import { PlanFallback } from './PlanFallback'
import { ROOMS, type RoomId } from './plan'
import styles from './home.module.css'

const Model = dynamic(() => import('./Model'), { ssr: false })

export function Home() {
  const reduced = useReducedMotion()
  const [gl, setGl] = useState<boolean | null>(null)
  const [from, setFrom] = useState<RoomId | null>(null)
  const [flying, setFlying] = useState(false)
  const enter = useRef<((id: RoomId) => boolean) | null>(null)

  useEffect(() => {
    setGl(hasWebGL())
    const f = new URLSearchParams(window.location.search).get('from')
    if (f && ROOMS.some((r) => r.id === f)) { setFrom(f as RoomId); window.history.replaceState(null, '', '/') }
  }, [])

  const go = (id: RoomId) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || !enter.current) return
    e.preventDefault(); enter.current(id)
  }

  return (
    <main id="main" className={`${styles.home} ${flying ? styles.flying : ''}`}>
      {gl === true && <Model reduced={reduced} from={from} onFlying={setFlying} bindEnter={(fn) => { enter.current = fn }} onFail={() => { enter.current = null; setGl(false) }} />}
      {gl === false && <div className={styles.fallbackWrap}><PlanFallback /></div>}
      <div className={styles.copy}>
        <div className="eyebrow">{site.name} · Kuala Lumpur</div>
        <h1>{site.headline}</h1>
        <p>Strategy, product and AI.</p>
      </div>
      <nav className={styles.nav} aria-label="Rooms">
        {ROOMS.filter((r) => !r.hidden).sort((a, b) => a.index.localeCompare(b.index)).map((r) => (
          <Link key={r.id} href={r.href} onClick={go(r.id)}>{r.label.toLowerCase()}</Link>
        ))}
      </nav>
      <div className={styles.corner}><SoundToggle /></div>
      {gl && <div className={styles.cap}>MODEL 1:500 · CARD &amp; INK<br />drag to turn · click a room to enter · ⌘K</div>}
    </main>
  )
}
