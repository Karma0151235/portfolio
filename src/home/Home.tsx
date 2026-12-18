'use client'
import { VisitorCount, useVisits } from '@/visits/counts'
import { TourLink, openTour } from './Tour'
import type { Visit } from '@/visits/visits'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { site } from '@/content/site'
import { subscribeNever, subscribeWebGL, webGLServerSnapshot, webGLSnapshot } from '@/sketch/hasWebGL'
import { SoundToggle } from '@/ui/SoundToggle'
import { ThemeToggle } from '@/ui/ThemeToggle'
import { useReducedMotion } from '@/ui/useReducedMotion'
import { PlanFallback } from './PlanFallback'
import { takeReturn } from './PlanLink'
import { Hello, helloDelay, useHelloName } from '@/hello/Hello'
import { ROOMS, type RoomId } from './plan'
import { klTime, skyAt, type Sky } from './sky'
import { Verger } from '@/verger/Verger'
import type { Entry } from '@/verger/search'
import styles from './home.module.css'

const Model = dynamic(() => import('./Model'), { ssr: false })

/** the room we came back from (?from=), read once per visit to the plan: the URL is tidied straight after */
let fromCache: RoomId | null | undefined
function readFrom(): RoomId | null {
  if (fromCache === undefined) {
    // the link we came by says which room (the URL isn't updated yet mid-navigation); ?from= covers a fresh load
    const f = takeReturn() ?? new URLSearchParams(window.location.search).get('from')
    fromCache = f && ROOMS.some((r) => r.id === f) ? (f as RoomId) : null
  }
  return fromCache
}

/** the sky over Kuala Lumpur, recomputed each half minute; ?sky=21:30 previews another time of day */
let preview: string | null | undefined
let skyCache: { key: string; sky: Sky } | null = null
function skyNow(): Sky {
  if (preview === undefined) preview = new URLSearchParams(window.location.search).get('sky')
  const d = (preview && klTime(preview)) || new Date()
  const key = d.toISOString().slice(0, 16)
  if (skyCache?.key !== key) skyCache = { key, sky: skyAt(d) }
  return skyCache.sky
}
const everyHalfMinute = (cb: () => void) => { const t = setInterval(cb, 30_000); return () => clearInterval(t) }

const NO_VISITS: Visit[] = []

export function Home({ verger = [], employers }: { verger?: Entry[]; employers?: React.ReactNode }) {
  const reduced = useReducedMotion()
  const glOk = useSyncExternalStore(subscribeWebGL, webGLSnapshot, webGLServerSnapshot)
  const [failed, setFailed] = useState(false)
  const gl = failed ? false : glOk
  const from = useSyncExternalStore(subscribeNever, readFrom, () => null)
  const sky = useSyncExternalStore(everyHalfMinute, skyNow, () => null)
  // coming back from a room: the copy stays hidden and the page stays paper until the model can climb out
  const [flying, setFlying] = useState(() => !!from && !reduced)
  const [ready, setReady] = useState(false)
  // past visitors, to walk the plan; none (or a failed fetch) just means an empty building
  const visitors = useVisits()?.visits ?? NO_VISITS
  const enter = useRef<((id: RoomId) => boolean) | null>(null)
  const lit = useRef<RoomId[]>([])
  // the hello: greets a new visitor on the plan, then keeps away for a while (see helloDelay); never over another dialog
  const [hello, setHello] = useState(false)
  const name = useHelloName()
  useEffect(() => {
    const ms = helloDelay({ returning: !!from, reduced })
    if (ms === null) return
    let t = 0
    const tryNow = () => {
      if (document.querySelector('[aria-modal="true"]')) { t = window.setTimeout(tryNow, 8000); return }
      setHello(true)
    }
    t = window.setTimeout(tryNow, ms)
    return () => clearTimeout(t)
  }, [from, reduced])

  useEffect(() => {
    if (fromCache) window.history.replaceState(null, '', '/')
    return () => { fromCache = undefined } // the next visit to the plan reads its own ?from=
  }, [])

  const go = (id: RoomId) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || !enter.current) return
    e.preventDefault(); enter.current(id)
  }

  return (
    <main id="main" className={`${styles.home} ${flying ? styles.flying : ''}`} data-sky={!sky ? 'day' : sky.night ? 'night' : sky.warm > 0.35 ? 'golden' : 'day'}>
      {gl === true && <Model reduced={reduced} sky={sky} from={from} lit={lit} onFlying={setFlying} onReady={() => setReady(true)} bindEnter={(fn) => { enter.current = fn }} onFail={() => { enter.current = null; setFailed(true) }} visitors={visitors} />}
      {gl === false && <div className={styles.fallbackWrap}><PlanFallback /></div>}
      {from && gl === true && !ready && !reduced && <div className={styles.cover} aria-hidden="true" />}
      <div className={styles.copy} data-clear="top">
        <div className="eyebrow">{site.name} · Kuala Lumpur{name ? ` · Hello, ${name}` : ''}</div>
        <h1>{site.headline}</h1>
        <p>I turn a business problem into a working product, and measure what it changed.</p>
        <div className={styles.links}>
          <Link href="/contact" className={styles.cta} onClick={(e) => go('contact')(e)}>Get in touch <span aria-hidden="true">→</span></Link>
          <TourLink />
          <Link href="/drawings" className={styles.set} data-pop><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 1v6M2.4 4.6 5 7.2l2.6-2.6M1.5 9h7" /></svg>Portfolio PDF</Link>
        </div>
        {employers}
      </div>
      {verger.length > 0 && (
        <div className={styles.vergerWrap}><Verger index={verger} onLight={(rooms) => { lit.current = rooms }} onGo={(href, e) => {
          const room = ROOMS.find((r) => r.href === href)
          if (room) go(room.id)(e)
        }} /></div>
      )}
      <nav className={styles.nav} aria-label="Rooms">
        {ROOMS.filter((r) => !r.hidden && !r.aside).sort((a, b) => a.index.localeCompare(b.index)).map((r) => (
          <Link key={r.id} href={r.href} onClick={go(r.id)}>{r.label.toLowerCase()}</Link>
        ))}
        <span className={styles.navSep} aria-hidden="true" />
        <button type="button" className={styles.navQuiet} onClick={() => setHello(true)}>say hello</button>
        <Link href="/privacy" data-pop className={styles.navQuiet}>privacy</Link>
      </nav>
      <div className={styles.corner}><SoundToggle /><ThemeToggle /></div>
      {hello && <Hello reduced={reduced} onClose={() => setHello(false)} onTour={openTour} />}
      {gl && (
        <div className={styles.cap}>
          <VisitorCount />
          {sky ? <>{sky.night ? 'NIGHT' : 'SUN'} OVER KUALA LUMPUR · {sky.clock}<br /></> : null}
          MODEL 1:500 · CARD &amp; INK<br />drag to turn · click a room to enter · ⌘K
        </div>
      )}
    </main>
  )
}
