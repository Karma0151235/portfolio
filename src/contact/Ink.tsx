'use client'
import { useState, type RefObject } from 'react'
import styles from './letter.module.css'

type Char = { c: string; id: number; wet: boolean }
const WET = 40 // letters still drying, at most

/** carry each letter's identity from one version of the text to the next, so only what was just typed goes on wet */
export function inked(was: Char[], text: string, next: number): Char[] {
  let a = 0, b = 0
  while (a < was.length && a < text.length && was[a].c === text[a]) a++
  while (b < was.length - a && b < text.length - a && was[was.length - 1 - b].c === text[text.length - 1 - b]) b++
  const typed = text.slice(a, text.length - b), wet = typed.length <= 12 // a paste goes on dry
  const out = [...was.slice(0, a), ...[...Array(typed.length)].map((_, i) => ({ c: typed[i], id: next + i, wet })), ...was.slice(was.length - b)]
  const oldest = next + typed.length - WET
  return out.map((x) => (x.wet && x.id < oldest ? { ...x, wet: false } : x))
}

/** the letter's text as ink, drawn exactly under the field's own (transparent) text: each letter goes on wet, then dries */
export function Ink({ text, box }: { text: string; box?: RefObject<HTMLDivElement | null> }) {
  const [s, set] = useState<{ text: string; chars: Char[]; next: number }>({ text: '', chars: [], next: 0 })
  if (s.text !== text) set({ text, chars: inked(s.chars, text, s.next), next: s.next + text.length + 1 })
  const parts: (string | Char)[] = []
  for (const x of s.chars) {
    if (x.wet && x.c.trim()) parts.push(x)
    else if (typeof parts[parts.length - 1] === 'string') parts[parts.length - 1] += x.c
    else parts.push(x.c)
  }
  return <div ref={box} className={styles.ink} aria-hidden="true">{parts.map((p) => (typeof p === 'string' ? p : <span key={p.id} data-c={p.c}>{p.c}</span>))}{'\u200b'}</div>
}
