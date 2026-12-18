'use client'
import Link from 'next/link'
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from 'react'
import { piano } from './piano'
import { audioHeld, fromBalance, levels, musicOn, needle, sound, toBalance, unlockAudio } from './sound'
import styles from './chrome.module.css'

/** drawing space: a beam on a pivot, music on the left end, sound effects on the right */
const W = 300, H = 168, CX = 150, BASE = 140, RISE = 70, HALF = 104, MAX_A = 0.32
const pivotY = (master: number) => BASE - 12 - master * RISE
const angleOf = (tilt: number) => -tilt * MAX_A // tilt < 0: music end down
const ends = (master: number, tilt: number) => {
  const a = angleOf(tilt), py = pivotY(master), dx = Math.cos(a) * HALF, dy = Math.sin(a) * HALF
  return { py, a, left: [CX - dx, py + dy] as const, right: [CX + dx, py - dy] as const }
}
const pct = (v: number) => `${Math.round(v * 100)}%`
const subscribeHymn = (cb: () => void) => piano.onHymn(cb)
const reducedQuery = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * The sound levels as a seesaw. Tilt the beam towards music or sound effects; the low end is the louder, and at
 * full tilt the high end falls silent. Raise or lower the pivot for both together (the master). A ball rolls
 * to whichever end is down: decoration, never a level. Each end and the pivot is also a keyboard slider.
 */
export function Balance({ onLeave }: { onLeave?: () => void }) {
  const music = useSyncExternalStore(levels.subscribe, levels.music, () => 0.7)
  const click = useSyncExternalStore(levels.subscribe, levels.sfx, () => 0.3)
  const playing = useSyncExternalStore(levels.subscribe, musicOn, () => false)
  const on = useSyncExternalStore(levels.subscribe, sound.enabled, () => false)
  const record = useSyncExternalStore(subscribeHymn, piano.hymn, () => piano.hymn())
  const { master, tilt } = toBalance(music, click)
  const g = ends(master, tilt)

  const svg = useRef<SVGSVGElement>(null)
  const ball = useRef<SVGCircleElement>(null)
  const disc = useRef<SVGGElement>(null)
  const geo = useRef(g)
  const playingRef = useRef(playing)
  useEffect(() => { geo.current = g; playingRef.current = playing })
  // whether the browser is holding the sound back, checked while the card is open (it changes without telling us)
  const [held, setHeld] = useState(false)
  useEffect(() => {
    const check = () => setHeld(audioHeld())
    check(); const id = setInterval(check, 400)
    return () => clearInterval(id)
  }, [])

  // the ball rolls to the low end, and the little record turns while the music plays
  useEffect(() => {
    const reduced = reducedQuery()
    let u = 0, v = 0, spin = 0, raf = 0, last = performance.now()
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.04, (now - last) / 1000); last = now
      const { a, py } = geo.current
      if (reduced) u = Math.sign(-a) * 0.86
      else {
        v += -Math.sin(a) * 7 * dt; v *= 0.95; u += v * dt
        if (u > 0.86) { u = 0.86; v *= -0.3 } else if (u < -0.86) { u = -0.86; v *= -0.3 }
      }
      // sit on top of the beam: lift by the ball's radius along the beam's normal
      const x = CX + Math.cos(a) * u * HALF - Math.sin(a) * 6.5, y = py - Math.sin(a) * u * HALF - Math.cos(a) * 6.5
      ball.current?.setAttribute('cx', x.toFixed(2)); ball.current?.setAttribute('cy', y.toFixed(2))
      if (!reduced && playingRef.current) { spin = (spin + dt * 200) % 360; disc.current?.setAttribute('transform', `rotate(${spin.toFixed(1)})`) }
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  /** any change from here is a wish to hear it: switch the sound on (the chip still mutes everything) */
  const apply = (next: { music?: number; sfx?: number }) => {
    if (!sound.enabled()) { unlockAudio(); sound.set(true) }
    if ((next.music ?? 0) > 0 && !needle.down()) needle.set(true)
    levels.set(next)
  }
  const at = (e: PointerEvent) => {
    const r = svg.current!.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H] as const
  }
  const drag = useRef<'music' | 'sfx' | 'master' | null>(null)
  const down = (part: 'music' | 'sfx' | 'master') => (e: PointerEvent) => {
    e.preventDefault()
    unlockAudio() // now, in the press: browsers count a press as permission to play, and the drag that follows as nothing
    svg.current?.setPointerCapture?.(e.pointerId)
    drag.current = part
  }
  const move = (e: PointerEvent) => {
    const part = drag.current
    if (!part) return
    const [x, y] = at(e), cur = toBalance(levels.music(), levels.sfx())
    if (part === 'master') {
      const m = Math.max(0, Math.min(1, (BASE - 12 - y) / RISE))
      apply(cur.master > 0 ? fromBalance(m, cur.tilt) : { music: m, sfx: m })
      return
    }
    // the end follows the pointer around the pivot
    const py = pivotY(cur.master), a = Math.atan2(y - py, part === 'music' ? CX - x : x - CX)
    const ang = Math.max(-MAX_A, Math.min(MAX_A, part === 'music' ? a : -a))
    const base = cur.master || 0.5
    apply(fromBalance(base, -ang / MAX_A))
  }
  const up = () => {
    if (drag.current === 'sfx' || drag.current === 'master') sound.note(3, 'open')
    drag.current = null
  }

  const keys = (part: 'music' | 'sfx' | 'master') => (e: KeyboardEvent) => {
    const step = ({ ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05, PageUp: 0.25, PageDown: -0.25 } as Record<string, number>)[e.key]
    const cur = part === 'music' ? levels.music() : part === 'sfx' ? levels.sfx() : levels.master()
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : step === undefined ? undefined : cur + step
    if (next === undefined) return
    e.preventDefault()
    if (part === 'master') { const b = toBalance(levels.music(), levels.sfx()); apply(b.master > 0 ? fromBalance(next, b.tilt) : { music: next, sfx: next }) }
    else apply({ [part]: next })
    if (part !== 'music') sound.note(3, 'open')
  }
  const slider = (part: 'music' | 'sfx' | 'master', label: string, v: number) => ({
    role: 'slider', tabIndex: 0, 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100,
    'aria-valuenow': Math.round(v * 100), 'aria-valuetext': v ? pct(v) : 'off',
    onKeyDown: keys(part), onPointerDown: down(part), className: styles.handle,
  })

  const [lx, ly] = g.left, [rx, ry] = g.right
  return (
    <div className={`${styles.balance} ${on ? '' : styles.muted}`}>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className={styles.seesaw} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <line x1={18} x2={W - 18} y1={BASE} y2={BASE} className={styles.ground} />
        {/* the stand: an A-frame from the floor to the pivot */}
        <path d={`M${CX} ${g.py + 3} L${CX - 13} ${BASE} M${CX} ${g.py + 3} L${CX + 13} ${BASE}`} className={styles.ink} />
        {/* the beam, with a notch every quarter */}
        <line x1={lx} y1={ly} x2={rx} y2={ry} className={styles.beam} />
        {[-0.5, 0.5].map((k) => {
          const x = CX + Math.cos(g.a) * k * HALF, y = g.py - Math.sin(g.a) * k * HALF
          return <line key={k} x1={x} y1={y - 3} x2={x} y2={y + 3} className={styles.thin} />
        })}
        <circle ref={ball} r={5} cx={CX} cy={g.py - 6.5} className={styles.ball} />

        {/* music end: a small record */}
        <g transform={`translate(${lx} ${ly - 10})`}>
          <g ref={disc}>
            <circle r={9} className={styles.disc} />
            <circle r={6} className={styles.groove} />
            <circle r={3} className={styles.label} />
            <line x1={0} y1={-1} x2={0} y2={-2.6} className={styles.mark} />
          </g>
        </g>
        <text x={lx} y={ly - 26} textAnchor="middle" className={styles.lvl}>music {music ? pct(music) : 'off'}</text>
        <g {...slider('music', 'Music volume', music)}>
          <rect x={lx - 24} y={ly - 40} width={48} height={52} />
        </g>

        {/* click end: a note head on its stem */}
        <g transform={`translate(${rx} ${ry - 9}) rotate(${(-g.a * 180) / Math.PI})`}>
          <ellipse rx={5.2} ry={3.6} transform="rotate(-22)" className={styles.notehead} />
          <line x1={4.8} y1={-1} x2={4.8} y2={-17} className={styles.ink} />
        </g>
        <text x={rx} y={ry - 30} textAnchor="middle" className={styles.lvl}>sfx {click ? pct(click) : 'off'}</text>
        <g {...slider('sfx', 'Sound effects volume', click)}>
          <rect x={rx - 24} y={ry - 44} width={48} height={56} />
        </g>

        {/* the pivot: drag it up or down for everything at once */}
        <circle cx={CX} cy={g.py + 3} r={3.6} className={styles.pin} />
        <text x={CX + 18} y={g.py + 24} className={styles.sub}>master {master ? pct(master) : 'off'}</text>
        <g {...slider('master', 'Master volume', master)}>
          <rect x={CX - 20} y={g.py - 12} width={40} height={36} />
        </g>
      </svg>

      <div className={styles.music}>
        {music > 0
          ? <span>{playing ? <>on the platter: {record.title}</> : 'the record is stopped'}</span>
          : <span>music off: lift the lid</span>}
        <Link href="/song-school" data-pop className={styles.to} onClick={onLeave}>Song School →</Link>
      </div>
      {on && held
        ? <button type="button" className={`${styles.hint} ${styles.held}`} onClick={() => unlockAudio()}>the browser is holding the sound back: tap here to let it play</button>
        : <p className={styles.hint}>{on ? 'tilt the beam · raise the pivot for both' : 'sound is off: move anything to turn it on'}</p>}
    </div>
  )
}
