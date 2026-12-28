'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useHelloName } from '@/hello/Hello'
import { sound } from '@/ui/sound'
import { useReducedMotion } from '@/ui/useReducedMotion'
import { Dove, Perched, Sprig } from './Dove'
import { Ink } from './Ink'
import { Pen } from './Pen'
import { MAX, wayOf } from './letter'
import styles from './letter.module.css'

type Stage = 'writing' | 'sending' | 'folding' | 'sent'
type Missing = 'message' | 'contact' | null

/**
 * A letter to Stephen: write first, then the sheet asks who it is from and how to answer. Once the server has it, the
 * sheet folds, a paper dove carries it off, and the thank-you is left in its place. Nothing typed is lost on a failure.
 */
export function LetterForm({ email }: { email?: string }) {
  const reduced = useReducedMotion()
  const [message, setMessage] = useState(''), [typed, setName] = useState<string | null>(null), [contact, setContact] = useState('')
  const known = useHelloName(), name = typed ?? known ?? '' // the name given in the hello, if there was one
  const [stage, setStage] = useState<Stage>('writing')
  const [missing, setMissing] = useState<Missing>(null), [tries, setTries] = useState(0)
  const [failed, setFailed] = useState<'limited' | 'unavailable' | null>(null)
  const [dove, setDove] = useState<{ from: [number, number]; at: [number, number] } | null>(null)
  const [stir, setStir] = useState(0)
  const [height, setHeight] = useState<number>()
  const card = useRef<HTMLDivElement>(null), form = useRef<HTMLFormElement>(null), area = useRef<HTMLTextAreaElement>(null), ink = useRef<HTMLDivElement>(null)
  const reach = useRef<HTMLInputElement>(null), thanks = useRef<HTMLHeadingElement>(null), again = useRef(false)
  const open = !!message.trim() || !!typed || !!contact

  // the sheet grows with the letter (measured without the room the layout gives it to spare)
  useLayoutEffect(() => { const a = area.current; if (a) { a.style.flex = 'none'; a.style.height = 'auto'; a.style.height = `${a.scrollHeight}px`; a.style.flex = '' } }, [message, stage])
  useEffect(() => {
    if (stage === 'sent') thanks.current?.focus({ preventScroll: true })
    if (stage === 'writing' && again.current) { again.current = false; area.current?.focus({ preventScroll: true }) }
  }, [stage])
  // what is missing gets a shake, as in the hello
  useEffect(() => {
    if (!tries || reduced) return
    form.current?.querySelector<HTMLElement>('[data-bad]')?.animate([0, -10, 10, -6, 6, -3, 0].map((x) => ({ translate: `${x}px 0` })), { duration: 360, easing: 'ease-out' })
  }, [tries, reduced])

  const send = async () => {
    if (stage !== 'writing') return
    const lack: Missing = !message.trim() ? 'message' : !wayOf(contact) ? 'contact' : null
    setFailed(null); setMissing(lack)
    if (lack) { setTries((n) => n + 1); (lack === 'message' ? area : reach).current?.focus(); return }
    setStage('sending')
    let ok = false, limited = false
    try {
      const r = await fetch('/api/letter', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: name.trim(), contact: contact.trim(), message: message.trim() }) })
      ok = r.ok; limited = r.status === 429
    } catch {}
    if (!ok) { setFailed(limited ? 'limited' : 'unavailable'); setStage('writing'); return }
    const c = card.current, f = form.current
    if (reduced || !c || !f) { sound.note(4, 'load'); setStage('sent'); return }
    // the sheet folds down to the letter the dove will take, in the middle of what is on the screen
    const r = c.getBoundingClientRect(), y = Math.max(120, Math.min(window.innerHeight - 90, r.top + r.height / 2)), x = r.left + r.width / 2
    setHeight(r.height); setStage('folding'); setDove({ from: [r.left + 78, r.top - 12], at: [x, y] }); sound.note(2)
    f.animate([
      { transform: 'none', opacity: 1 },
      { transform: `translateY(${(y - r.top - r.height / 2) * 0.6}px) scale(.62, .34)`, opacity: 1, offset: 0.55 },
      { transform: `translateY(${y - r.top - r.height / 2}px) scale(${34 / r.width}, ${22 / r.height})`, opacity: 0 },
    ], { duration: 520, easing: 'cubic-bezier(.32, .72, 0, 1)', fill: 'forwards' })
  }
  const another = () => { again.current = true; setMessage(''); setHeight(undefined); setStage('writing') }

  // the sheet is folded by what has been written: most of the way by the message, and the last of it by who it is from
  const fold = Math.min(1, message.trim().length / 60) * 0.7 + (name.trim() ? 0.1 : 0) + (wayOf(contact) ? 0.2 : 0)
  const first = name.trim().split(/\s+/)[0]
  return (
    <section className={styles.wrap} aria-label="Write to me">
      <div ref={card} className={styles.card} data-stage={stage} style={height ? { minHeight: height } : undefined}>
        {(stage === 'writing' || stage === 'sending') && <Perched fold={fold} stir={stir} reduced={reduced} />}
        {stage === 'sent' ? (
          <div className={styles.done}>
            <Sprig />
            <h2 ref={thanks} tabIndex={-1} className={styles.h}>Thanks{first ? `, ${first}` : ''}.</h2>
            <p className={styles.sub}>Your message is with me. I’ll reply to <b>{contact.trim()}</b>.</p>
            <button type="button" className={styles.quiet} onClick={another}>Write another</button>
          </div>
        ) : (
          <form ref={form} className={styles.form} noValidate inert={stage === 'folding'} onSubmit={(e) => { e.preventDefault(); void send() }}
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void send() } }}>
            <label className={styles.to} htmlFor="letter-message">Write to me</label>
            <div className={styles.field} data-bad={missing === 'message' ? '' : undefined}>
              <Ink text={message} box={ink} />
              <textarea ref={area} id="letter-message" rows={3} maxLength={MAX} value={message} readOnly={stage !== 'writing'}
                placeholder="A role, a project, a question, or just hello" aria-invalid={missing === 'message' || undefined} aria-describedby="letter-err"
                onChange={(e) => { setMessage(e.target.value); setMissing(null); setStir((n) => n + 1) }} />
              {!reduced && <Pen area={area} ink={ink} text={message} />}
            </div>
            <div className={styles.more} data-open={open || undefined} inert={!open}><div>
              <div className={styles.pair}>
                <div className={styles.field}><label htmlFor="letter-name">Your name</label>
                  <input id="letter-name" autoComplete="name" maxLength={60} value={name} readOnly={stage !== 'writing'} onChange={(e) => { setName(e.target.value); setStir((n) => n + 1) }} /></div>
                <div className={styles.field} data-bad={missing === 'contact' ? '' : undefined}><label htmlFor="letter-contact">Email or phone</label>
                  <input ref={reach} id="letter-contact" autoComplete="email" maxLength={120} placeholder="so I can reply" value={contact} readOnly={stage !== 'writing'}
                    aria-invalid={missing === 'contact' || undefined} aria-describedby="letter-err" onChange={(e) => { setContact(e.target.value); setMissing(null); setStir((n) => n + 1) }} /></div>
              </div>
            </div></div>
            <div className={styles.foot}>
              <p id="letter-err" className={styles.note} role="alert" data-bad={missing || failed ? '' : undefined}>
                {missing === 'message' ? 'Write a line or two first.'
                  : missing === 'contact' ? (contact.trim() ? 'That doesn’t look like an email or phone number yet.' : 'Add an email or phone number so I can reply.')
                    : failed ? <>{failed === 'limited' ? 'That’s the limit for today.' : 'That didn’t send.'} Your words are still here{email ? <>, or <a href={`mailto:${email}?body=${encodeURIComponent(message.trim())}`}>email them to me</a></> : null}.</> : null}
              </p>
              <button type="submit" className={styles.go} aria-disabled={stage !== 'writing' || undefined}>{stage === 'writing' ? <>Send <span aria-hidden="true">→</span></> : 'Sending…'}</button>
            </div>
          </form>
        )}
      </div>
      <p className={styles.private}>Only I see this. <a href="/privacy">Privacy</a></p>
      {dove && <Dove from={dove.from} at={dove.at} onPickup={() => sound.note(4, 'load')} onClear={() => setStage('sent')} onGone={() => setDove(null)} />}
    </section>
  )
}
