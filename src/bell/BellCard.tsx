'use client'
import { useEffect, useState, type Ref } from 'react'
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
 * and room for an optional note. Anchored by the bell on wide screens, a sheet at the bottom on narrow ones.
 */
export function BellCard({ status, onClose, onNote, ref }: { status: BellStatus | null; onClose(): void; onNote(note: string): Promise<NoteResult>; ref?: Ref<HTMLDivElement> }) {
  const [note, setNote] = useState('')
  const [noted, setNoted] = useState<NoteResult | 'sending' | null>(null)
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
    setNoted(await onNote(text).catch(() => 'unavailable' as const))
  }
  return (
    <div ref={ref} className={styles.anchor}>
      {status && (
        <div className={styles.card} role="dialog" aria-label="The bell">
          <div className={styles.who}>
            <svg className={styles.mark} viewBox="-8 -8 16 16" aria-hidden="true"><path d="M-4.5 4 C-4.5 -1 -3 -5 0 -5 C3 -5 4.5 -1 4.5 4 Z M-6 4 H6 M0 4 V6" /></svg>
            The bell
            <button type="button" className={styles.x} aria-label="Close" onClick={onClose}>×</button>
          </div>
          <p className={styles.said} aria-live="polite">{SAID[status]}</p>
          {noted === 'sent' ? <p className={styles.done}>Sent.</p> : (
            <form className={styles.note} onSubmit={(e) => { e.preventDefault(); void send() }}>
              <textarea aria-label="Add a note" placeholder="Add a note, and your email if you'd like a reply" maxLength={500} rows={2}
                value={note} onChange={(e) => setNote(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void send() } }} />
              <div className={styles.row}>
                <span className={styles.hint}>{noted === 'limited' || noted === 'unavailable' ? "Couldn't send that just now." : `${note.length}/500`}</span>
                <button type="submit" disabled={!note.trim() || noted === 'sending'}>send</button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  )
}
