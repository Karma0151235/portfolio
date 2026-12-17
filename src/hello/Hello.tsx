'use client'
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ROLES, validEmail, validPhone } from './answers'
import styles from './hello.module.css'

const SEEN = 'pf.hello', NAME = 'pf.hello.name'
const store = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch {} }

const AT = 'pf.hello.at'
const HOUR = 3_600_000
/** how long the hello stays away: a day after it was skipped or closed, a month after the visitor answered */
export const AGAIN = { seen: 24 * HOUR, done: 30 * 24 * HOUR }

/**
 * When to say hello on this visit to the plan, in ms, or null for not at all. Like a sign-in prompt: it greets a new
 * visitor shortly after the plan appears, then keeps away across reloads until its time is up (`AGAIN`). Never in
 * the owner's browser (`/?me`) or an automated one. `/?hello` forces it, for checking it.
 */
export function helloDelay({ returning, reduced, now = Date.now() }: { returning: boolean; reduced: boolean; now?: number }): number | null {
  try {
    if (new URLSearchParams(window.location.search).has('hello')) return 400
    if (localStorage.getItem('pf.me') === '1' || navigator.webdriver) return null
    const state = localStorage.getItem(SEEN), at = Number(localStorage.getItem(AT))
    if (state && at && now - at < (state === 'done' ? AGAIN.done : AGAIN.seen)) return null
  } catch { return null }
  // the climb out of a room takes about a second, and a first arrival wants a moment to see the building
  return returning ? (reduced ? 600 : 1300) : 2500
}

/** the visitor's first name, once they've given it (this browser only) */
export function useHelloName(): string | null {
  return useSyncExternalStore(
    (cb) => { window.addEventListener('storage', cb); window.addEventListener('pf-hello', cb); return () => { window.removeEventListener('storage', cb); window.removeEventListener('pf-hello', cb) } },
    () => { try { return localStorage.getItem(NAME) } catch { return null } },
    () => null,
  )
}

type Who = { name: string; role: string; other: string; way: '' | 'email' | 'phone' | 'none'; email: string; phone: string }
const TICK = <span className={styles.tick}><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2l2.4 2.4 4.6-5" /></svg></span>

/**
 * Three short questions, one at a time: a name, which of a few roles fits, and how Stephen can reach them.
 * Steps slide the way you're going; Enter continues, 1–7 picks a role, Esc closes. On a phone it is a
 * bottom sheet you can flick away. Answers go privately to Stephen; nothing is shown on the site.
 */
export function Hello({ onClose, onTour, reduced }: { onClose(): void; onTour?(): void; reduced: boolean }) {
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [leaving, setLeaving] = useState<{ step: number; dir: number; key: number } | null>(null)
  const [who, setWho] = useState<Who>({ name: '', role: '', other: '', way: '', email: '', phone: '' })
  const [bad, setBad] = useState(0) // a counter, so each failed send replays the shake
  const [shown, setShown] = useState(false)
  const [sheet] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 600px)').matches)
  const card = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const cur = useRef<HTMLDivElement>(null)
  const opener = useRef<Element | null>(null)
  const timer = useRef(0)
  const seq = useRef(0)
  const answered = useRef(false)
  const [height, setHeight] = useState<number | null>(null)
  const set = (p: Partial<Who>) => setWho((w) => ({ ...w, ...p }))

  useEffect(() => {
    opener.current = document.activeElement
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)))
    return () => { cancelAnimationFrame(r); clearTimeout(timer.current) }
  }, [])

  // the card's height follows the step inside it
  useLayoutEffect(() => {
    const el = cur.current
    if (!el) return
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight)); ro.observe(el)
    setHeight(el.offsetHeight)
    return () => ro.disconnect()
  }, [step])

  // whatever the current step marks data-autofocus gets the focus: on arrival, and when a choice opens a field
  const otherOpen = who.role === 'other'
  useLayoutEffect(() => {
    const el = cur.current?.querySelector<HTMLElement>('[data-autofocus]')
    if (el && document.activeElement !== el) el.focus({ preventScroll: true })
  }, [step, otherOpen, who.way])

  // a failed send shakes the field (animated in place, so the input keeps its focus and what was typed)
  useEffect(() => {
    if (!bad || reduced) return
    cur.current?.querySelector<HTMLElement>('[data-bad]')?.animate(
      [0, -10, 10, -6, 6, -3, 0].map((x) => ({ translate: `${x}px 0` })), { duration: 360, easing: 'ease-out' })
  }, [bad, reduced])

  const go = (to: number) => {
    if (to < 0 || to > 3) return
    const d = to > step ? 1 : -1
    setLeaving({ step, dir: d, key: ++seq.current }); setDir(d); setStep(to); setBad(0)
    clearTimeout(timer.current); timer.current = window.setTimeout(() => setLeaving(null), reduced ? 0 : 440)
  }

  const close = (instant = false) => {
    store(SEEN, answered.current ? 'done' : 'seen'); store(AT, String(Date.now()))
    if (instant || reduced) onClose()
    else { setShown(false); window.setTimeout(onClose, 320) }
    ;(opener.current as HTMLElement | null)?.focus?.({ preventScroll: true })
  }

  // the thanks card's way on: the hello steps aside at once and the tour grows from its button
  const toTour = () => { close(true); onTour?.() }

  const send = (none = false) => {
    const w = none ? 'none' : who.way, value = w === 'email' ? who.email : who.phone
    if (w !== 'none' && !(w === 'email' ? validEmail(value) : validPhone(value))) { setBad((n) => n + 1); return }
    const role = who.role === 'other' ? who.other.trim() : who.role, name = who.name.trim()
    if (none) set({ way: 'none' })
    if (name || role || w !== 'none') {
      answered.current = true
      void fetch('/api/hello', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, role, way: w || 'none', contact: w === 'none' ? '' : value.trim() }) }).catch(() => {})
    }
    if (who.name.trim()) { store(NAME, who.name.trim()); window.dispatchEvent(new Event('pf-hello')) }
    go(3)
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); close() }
    if (e.key === 'Tab' && card.current) {
      const f = [...card.current.querySelectorAll<HTMLElement>('button:not([disabled]), input')].filter((x) => x.offsetParent && !x.closest('[inert]'))
      if (!f.length) return
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus() }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus() }
    }
  }

  // the phone sheet: drag down to close; a flick keeps its speed into a spring; dragging up meets resistance
  const drag = useRef({ on: false, y0: 0, y: 0, lastY: 0, lastT: 0, vy: 0 })
  const setDrag = (y: number) => card.current?.style.setProperty('--drag', `${y}px`)
  const dragStart = (e: React.PointerEvent) => {
    if (!sheet || (e.target as HTMLElement).closest('button')) return
    const d = drag.current; d.on = true; d.y0 = e.clientY - d.y; d.lastY = e.clientY; d.lastT = performance.now()
    card.current?.setAttribute('data-dragging', ''); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const dragMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d.on) return
    const raw = e.clientY - d.y0
    d.y = raw < 0 ? -Math.pow(-raw, 0.7) : raw
    const now = performance.now(); d.vy = ((e.clientY - d.lastY) / Math.max(1, now - d.lastT)) * 1000; d.lastY = e.clientY; d.lastT = now
    setDrag(d.y)
  }
  const dragEnd = () => {
    const d = drag.current
    if (!d.on || !card.current) return
    d.on = false; card.current.removeAttribute('data-dragging')
    const h = card.current.offsetHeight, shut = d.y > h * 0.35 || d.vy > 700, to = shut ? h + 40 : 0
    // critically damped spring (no bounce) that starts at the release velocity
    let x = d.y, v = d.vy, last = performance.now()
    const k = 170, c = 2 * Math.sqrt(k)
    const tick = () => {
      // real elapsed time in small substeps, so a slow frame doesn't slow the spring down
      const now = performance.now(); let left = Math.min(0.1, (now - last) / 1000); last = now
      while (left > 0) { const dt = Math.min(1 / 240, left); v += (-k * (x - to) - c * v) * dt; x += v * dt; left -= dt }
      setDrag(x)
      if (shut && x > to - 2) { d.y = 0; close(true); return }
      if (!shut && Math.abs(x - to) < 0.3 && Math.abs(v) < 4) { setDrag(0); d.y = 0; return }
      requestAnimationFrame(tick)
    }
    tick()
  }

  const view = (i: number) => {
    if (i === 0) return (
      <>
        <div className="eyebrow">Hello</div>
        <h2 className={styles.h}>What&apos;s your name?</h2>
        <p className={styles.sub}>So Stephen knows who stopped by.</p>
        <div className={styles.field}>
          <input data-autofocus aria-label="Your name" autoComplete="given-name" placeholder="First name is fine" maxLength={40} value={who.name}
            onChange={(e) => set({ name: e.target.value.replace(/^\s+/, '') })}
            onKeyDown={(e) => { if (e.key === 'Enter' && who.name.trim()) { e.preventDefault(); go(1) } }} />
        </div>
        <button type="button" className={styles.go} disabled={!who.name.trim()} onClick={() => go(1)}>Continue<kbd>↵</kbd></button>
      </>
    )
    if (i === 1) return (
      <div onKeyDown={(e) => {
        const k = Number(e.key)
        if (k >= 1 && k <= 7 && (e.target as HTMLElement).tagName !== 'INPUT') {
          e.preventDefault()
          const b = e.currentTarget.querySelectorAll<HTMLButtonElement>('[data-role]')[k - 1]; b?.focus(); b?.click()
        }
      }}>
        <div className="eyebrow">Nice to meet you{who.name ? `, ${who.name.trim()}` : ''}</div>
        <h2 className={styles.h}>Which of these is closest?</h2>
        <ul className={styles.opts}>
          {[...ROLES, 'Something else'].map((r, n) => {
            const id = n === ROLES.length ? 'other' : r, on = who.role === id
            return (
              <li key={r} style={{ '--i': n } as React.CSSProperties}>
                <button type="button" data-role={id} aria-pressed={on} className={styles.opt} data-autofocus={(n === 0 && !who.role) || (on && id !== 'other') || undefined}
                  onClick={() => {
                    set({ role: id }); clearTimeout(timer.current)
                    if (id !== 'other') timer.current = window.setTimeout(() => go(2), reduced ? 0 : 420) // long enough to see the tick land
                  }}>
                  <span className={styles.key}>{n + 1}</span>{r}{TICK}
                </button>
                {id === 'other' && (
                  <div className={styles.other} data-open={on || undefined}><div>
                    <div className={styles.field}>
                      <input aria-label="What brings you here?" maxLength={60} placeholder="What brings you here?" value={who.other} tabIndex={on ? 0 : -1}
                        data-autofocus={on || undefined}
                        onChange={(e) => set({ other: e.target.value })}
                        onKeyDown={(e) => { if (e.key === 'Enter' && who.other.trim()) { e.preventDefault(); go(2) } }} />
                    </div>
                    <button type="button" className={styles.go} tabIndex={on ? 0 : -1} disabled={!who.other.trim()} onClick={() => go(2)}>Continue<kbd>↵</kbd></button>
                  </div></div>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    )
    if (i === 2) {
      const value = who.way === 'email' ? who.email : who.phone
      const way = (w: 'email' | 'phone', label: string, icon: React.ReactNode, input: React.ReactNode) => (
        <div className={styles.way} data-way={w}>
          <button type="button" aria-expanded={who.way === w} data-autofocus={(!who.way && w === 'email') || undefined}
            onClick={() => { setBad(0); set({ way: who.way === w ? '' : w }) }}>
            {icon}{label}<span className={styles.chg}>change</span>
          </button>
          <div className={styles.field} data-bad={bad && who.way === w ? '' : undefined}>{input}
            <div className={styles.err} role="alert">{bad && who.way === w ? (w === 'email' ? "That doesn't look like an email yet" : 'Add a number with its country code') : ''}</div>
          </div>
        </div>
      )
      const enter = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && value.trim()) { e.preventDefault(); send() } }
      return (
        <>
          <div className="eyebrow">Last one</div>
          <h2 className={styles.h}>How should Stephen reach you?</h2>
          <div className={styles.ways} data-way={who.way === 'email' || who.way === 'phone' ? who.way : undefined}>
            {way('email', 'Email', <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><rect x="2" y="4" width="14" height="10" rx="1.5" /><path d="M2.5 4.5l6.5 5 6.5-5" /></svg>,
              <input type="email" inputMode="email" autoComplete="email" aria-label="Your email" placeholder="you@company.com" value={who.email} tabIndex={who.way === 'email' ? 0 : -1}
                data-autofocus={who.way === 'email' || undefined} onChange={(e) => { setBad(0); set({ email: e.target.value.trim() }) }} onKeyDown={enter} />)}
            {way('phone', 'Phone', <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><rect x="5" y="2" width="8" height="14" rx="1.5" /><path d="M8 13.5h2" /></svg>,
              <input type="tel" inputMode="tel" autoComplete="tel" aria-label="Your phone number" placeholder="+60 12 345 6789" value={who.phone} tabIndex={who.way === 'phone' ? 0 : -1}
                data-autofocus={who.way === 'phone' || undefined} onChange={(e) => { setBad(0); set({ phone: e.target.value }) }} onKeyDown={enter} />)}
          </div>
          <button type="button" className={styles.go} disabled={!(who.way === 'email' || who.way === 'phone') || !value.trim()} onClick={() => send()}>Send to Stephen<kbd>↵</kbd></button>
          <button type="button" className={styles.quiet} onClick={() => send(true)}>No need, I&apos;m just looking →</button>
          <p className={styles.private}>Only Stephen sees this. It&apos;s never shown on the site, and you can ask him to delete it. <a href="/privacy" target="_blank">Privacy</a></p>
        </>
      )
    }
    const reached = who.way === 'email' || who.way === 'phone'
    return (
      <div className={styles.done}>
        <svg viewBox="0 0 160 120" aria-hidden="true">
          <circle cx="60" cy="30" r="9" pathLength={1} style={{ '--k': 0 } as React.CSSProperties} />
          <path d="M60 39 L60 76 M60 50 L44 64 M60 50 L76 62 M60 76 L48 102 M60 76 L72 102" pathLength={1} style={{ '--k': 1 } as React.CSSProperties} />
          <path d="M70 24 L92 10 L156 10" pathLength={1} className={styles.thin} style={{ '--k': 2 } as React.CSSProperties} />
          <text x="95" y="5">{(who.name.trim() || 'you').toUpperCase().slice(0, 10)}</text>
        </svg>
        <h2 className={styles.h}>Thanks{who.name.trim() ? `, ${who.name.trim()}` : ''}.</h2>
        <p className={styles.sub}>{reached ? 'Stephen will be in touch.' : 'Enjoy the rest of the building.'}</p>
        {onTour ? (
          <>
            <button type="button" className={styles.go} data-autofocus onClick={toTour}>
              <svg className={styles.play} viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 1.5v7l6-3.5z" /></svg>
              Watch the 1-minute tour
            </button>
            <button type="button" className={styles.quiet} onClick={() => close()}>Back to the plan</button>
          </>
        ) : (
          <button type="button" className={styles.go} data-autofocus onClick={() => close()}>Back to the plan</button>
        )}
      </div>
    )
  }

  return (
    <div className={styles.veil} data-in={shown || undefined} data-sheet={sheet || undefined} onKeyDown={onKey}
      onPointerDown={(e) => { if (e.target === e.currentTarget) close() }}>
      <div className={styles.card} ref={card} role="dialog" aria-modal="true" aria-label="Say hello">
        {sheet && <div className={styles.grab} onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerCancel={dragEnd} aria-hidden="true" />}
        <div className={styles.top} onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerCancel={dragEnd}>
          <button type="button" className={styles.icon} aria-label="Back" disabled={step === 0 || step === 3} onClick={() => go(step - 1)}>←</button>
          <div className={styles.prog} aria-hidden="true">{[0, 1, 2].map((k) => <span key={k} data-on={k < step || undefined}><i /></span>)}</div>
          <button type="button" className={styles.skip} style={{ visibility: step === 3 ? 'hidden' : 'visible' }} onClick={() => go(step + 1)}>skip</button>
        </div>
        <div className={styles.body} ref={body} style={height ? { height } : undefined}>
          {leaving && leaving.step !== step && (
            <div key={`l${leaving.key}`} className={`${styles.step} ${styles.away}`} style={{ '--dir': leaving.dir } as React.CSSProperties} aria-hidden="true" inert>
              {view(leaving.step)}
            </div>
          )}
          <div key={`s${step}`} ref={cur} className={`${styles.step} ${leaving ? styles.enter : ''}`} style={{ '--dir': dir } as React.CSSProperties}>
            {view(step)}
          </div>
        </div>
      </div>
    </div>
  )
}
