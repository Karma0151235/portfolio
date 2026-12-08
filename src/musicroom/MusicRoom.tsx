'use client'
import Link from 'next/link'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { hands } from '@/ui/hands'
import { HYMNS } from '@/ui/hymns'
import { INSTRUMENTS, type InstrumentId } from '@/ui/instruments'
import { piano } from '@/ui/piano'
import { sound } from '@/ui/sound'
import { Drawing } from './drawings'
import styles from './musicroom.module.css'

/** the computer's keys, laid out like a piano's: the home row is white, the row above is black */
export const KEYMAP = ['a', 'w', 's', 'e', 'd', 'f', 't', 'g', 'y', 'h', 'u', 'j', 'k', 'o', 'l', 'p', ';']
const LOW = 60 // middle C
const KEYS = Array.from({ length: KEYMAP.length }, (_, i) => LOW + i)
const BLACK = new Set([1, 3, 6, 8, 10])
const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']

const subscribeBand = (cb: () => void) => piano.onBand(cb)
const subscribeHymn = (cb: () => void) => piano.onHymn(cb)
const subscribeSound = (cb: () => void) => sound.subscribe(cb)
const subscribePick = (cb: () => void) => hands.onPick(cb)

export function MusicRoom() {
  const band = useSyncExternalStore(subscribeBand, piano.band, () => 'piano' as InstrumentId)
  const record = useSyncExternalStore(subscribeHymn, piano.hymn, () => HYMNS[0])
  const on = useSyncExternalStore(subscribeSound, sound.enabled, () => false)
  const held = useSyncExternalStore(subscribePick, hands.instrument, () => 'piano' as InstrumentId)
  const [octave, setOctave] = useState(0)
  const [down, setDown] = useState<ReadonlySet<number>>(new Set())
  const drawings = useRef<Partial<Record<InstrumentId, HTMLElement | null>>>({})
  const octRef = useRef(octave)
  const sounding = useRef(new Map<number, number>()) // key on screen -> midi sounding (the octave may change while held)

  const shift = (d: number) => setOctave((o) => { const n = Math.max(-2, Math.min(2, o + d)); octRef.current = n; return n })

  const press = (key: number) => {
    if (sounding.current.has(key)) return
    const midi = key + octRef.current * 12
    sounding.current.set(key, midi)
    hands.down(hands.instrument(), midi)
    setDown((s) => new Set(s).add(key))
  }
  const lift = (key: number) => {
    const midi = sounding.current.get(key)
    if (midi === undefined) return
    sounding.current.delete(key)
    hands.up(midi)
    setDown((s) => { const n = new Set(s); n.delete(key); return n })
  }

  // the computer's keyboard plays too (unless you're typing somewhere)
  useEffect(() => {
    const typing = (e: KeyboardEvent) => e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement)?.closest?.('input, textarea, [contenteditable]')
    const kd = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat) return
      const k = e.key.toLowerCase()
      if (k === 'z') { shift(-1); return }
      if (k === 'x') { shift(1); return }
      const i = KEYMAP.indexOf(k)
      if (i >= 0) { e.preventDefault(); press(KEYS[i]) }
    }
    const ku = (e: KeyboardEvent) => { const i = KEYMAP.indexOf(e.key.toLowerCase()); if (i >= 0) lift(KEYS[i]) }
    const letGo = () => { for (const k of [...sounding.current.keys()]) lift(k) }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    window.addEventListener('blur', letGo); document.addEventListener('visibilitychange', letGo)
    return () => {
      letGo()
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku)
      window.removeEventListener('blur', letGo); document.removeEventListener('visibilitychange', letGo)
    }
  }, [])

  // the instrument playing the record moves with it, so you can see where the music is coming from
  useEffect(() => piano.onNote((melody) => {
    const el = drawings.current[piano.band()]
    if (!melody || !el) return
    el.classList.add(styles.sounding)
    window.setTimeout(() => el.classList.remove(styles.sounding), 160)
  }), [])

  const whites = KEYS.filter((k) => !BLACK.has(k % 12))
  return (
    <div className={styles.room}>
      <p className={styles.record}>
        <span className="eyebrow">{on ? 'On the turntable' : 'On the turntable · stopped'}</span>
        <span className={styles.recordLine}>
          <Link href="/song-school">{record.title}</Link>, played on the {band}.
          {!on && <button type="button" className={styles.inline} onClick={() => sound.set(true)}>Drop the needle</button>}
        </span>
      </p>

      <ul className={styles.instruments}>
        {INSTRUMENTS.map((ins) => (
          <li key={ins.id} className={`${styles.card} ${band === ins.id ? styles.isBand : ''} ${held === ins.id ? styles.isHeld : ''}`}>
            <figure className={styles.drawing} ref={(el) => { drawings.current[ins.id] = el }}><Drawing id={ins.id} /></figure>
            <h2 className={styles.name}>{ins.name}</h2>
            <p className={styles.how}>{ins.how}</p>
            <div className={styles.actions}>
              <button type="button" className={styles.chip} aria-pressed={band === ins.id} aria-label={`${ins.name} plays the record`}
                onClick={() => piano.setBand(ins.id)}>plays the record</button>
              <button type="button" className={styles.chip} aria-pressed={held === ins.id} aria-label={`${ins.name} in your hands`}
                onClick={() => hands.pick(ins.id)}>in your hands</button>
            </div>
          </li>
        ))}
      </ul>

      <section className={styles.keys} aria-label={`Keyboard: playing the ${held}`}>
        <div className={styles.keysHead}>
          <span className="eyebrow">In your hands · {held}</span>
          <span className={styles.octave}>
            <button type="button" onClick={() => shift(-1)} aria-label="Octave down">−</button>
            <span>octave {octave > 0 ? `+${octave}` : octave}</span>
            <button type="button" onClick={() => shift(1)} aria-label="Octave up">+</button>
          </span>
        </div>
        <div className={styles.board} style={{ '--whites': whites.length } as React.CSSProperties}>
          {KEYS.map((k, i) => {
            const black = BLACK.has(k % 12)
            const pos = whites.filter((w) => w < k).length
            return (
              <button key={k} type="button" tabIndex={-1}
                className={`${black ? styles.black : styles.white} ${down.has(k) ? styles.down : ''}`}
                style={{ '--at': black ? pos : pos } as React.CSSProperties}
                aria-label={`${NAMES[k % 12]}${Math.floor((k + octave * 12) / 12) - 1}`}
                onPointerDown={(e) => { e.preventDefault(); e.currentTarget.releasePointerCapture?.(e.pointerId); press(k) }}
                onPointerEnter={(e) => { if (e.buttons & 1) press(k) }}
                onPointerUp={() => lift(k)} onPointerLeave={() => lift(k)} onPointerCancel={() => lift(k)}
              >
                <span className={styles.letter}>{KEYMAP[i].toUpperCase()}</span>
              </button>
            )
          })}
        </div>
        <p className={styles.help}>Play with the mouse or a finger, or the letters on your keyboard. Z and X move an octave. Any note, wrong ones included.</p>
      </section>
    </div>
  )
}
