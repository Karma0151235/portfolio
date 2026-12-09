'use client'
import { useEffect, useRef, useState, type Ref } from 'react'
import styles from './bell.module.css'

export type BellStatus = 'sending' | 'sent' | 'limited' | 'unavailable'
type NoteResult = 'sent' | 'limited' | 'unavailable'

const SAID: Record<BellStatus, string> = {
  sending: 'Ringing…',
  sent: "Rung. Stephen's phone just buzzed.",
  limited: 'Rung.',
  unavailable: "Rung, but the message couldn't be sent.",
}

/**
 * What the bell says when it's rung, in the verger's card style: whether the phone buzzed (only if it did),
 * and one line for an optional note, sent with Enter or the arrow. Beside the bell on wide screens, a sheet
 * at the bottom on narrow ones.
 */
export function BellCard({ status, onClose, onNote, ref }: { status: BellStatus | null; onClose(): void; onNote(note: string, book: boolean): Promise<NoteResult>; ref?: Ref<HTMLDivElement> }) {
  const [note, setNote] = useState('')
  const [book, setBook] = useState(false)
  const [noted, setNoted] = useState<NoteResult | 'sending' | null>(null)
  const field = useRef<HTMLInputElement>(null)
  // with a mouse, ready to type; on touch, no keyboard unless they ask for it
  const open = !!status
  useEffect(() => {
    if (open && typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches) field.current?.focus({ preventScroll: true })
  }, [open])
  useEffect(() => {
    if (!status) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [status, onClose])
  useEffect(() => {
    if (noted !== 'sent') return
    const t = setTimeout(onClose, 1600)
    return () => clearTimeout(t)
  }, [noted, onClose])
  const send = async () => {
    const text = note.trim()
    if (!text || noted === 'sending') return
    setNoted('sending')
    setNoted(await onNote(text, book).catch(() => 'unavailable' as const))
  }
  const failed = noted === 'limited' || noted === 'unavailable'
  return (
    <div ref={ref} className={styles.anchor}>
      {status && (
        <div className={styles.card} role="dialog" aria-label="The bell">
          <div className={styles.head}>
            <span className={styles.who}>
              <svg className={styles.mark} viewBox="-8 -8 16 16" aria-hidden="true"><path d="M-4.5 4 C-4.5 -1 -3 -5 0 -5 C3 -5 4.5 -1 4.5 4 Z M-6 4 H6 M0 4 V6" /></svg>
              The bell
            </span>
            <button type="button" className={styles.x} aria-label="Close" onClick={onClose}>
              <svg viewBox="-6 -6 12 12" aria-hidden="true"><path d="M-3.5 -3.5 L3.5 3.5 M3.5 -3.5 L-3.5 3.5" /></svg>
            </button>
          </div>
          <p className={styles.said} aria-live="polite">{SAID[status]}</p>
          {noted === 'sent' ? <p className={styles.done}>Sent.</p> : (
            <form className={styles.note} onSubmit={(e) => { e.preventDefault(); void send() }}>
              <input ref={field} aria-label="Add a note" placeholder="Leave a note, or your email" maxLength={500} autoComplete="off"
                value={note} onChange={(e) => setNote(e.target.value)} />
              <button type="submit" aria-label="Send note" disabled={!note.trim() || noted === 'sending'}>
                <svg viewBox="-8 -8 16 16" aria-hidden="true"><path d="M-4 0 H4 M0.5 -3.5 L4 0 L0.5 3.5" /></svg>
              </button>
              <label className={styles.book}>
                <input type="checkbox" checked={book} onChange={(e) => setBook(e.target.checked)} />
                Sign the visitors&apos; book <span>(public once Stephen approves; emails and links taken out)</span>
              </label>
            </form>
          )}
          {failed && <p className={styles.hint}>Couldn&apos;t send that just now.</p>}
        </div>
      )}
    </div>
  )
}
