'use client'
import Link from 'next/link'
import type { ComponentProps } from 'react'
import { sound } from './sound'

/** A Link that plays a piano note on click (only when sound is on), and opens its page out of itself (data-pop). */
export function NoteLink({ note, kind = 'open', onClick, ...rest }: ComponentProps<typeof Link> & { note: number; kind?: 'open' | 'back' }) {
  return <Link data-pop={kind === 'open' || undefined} {...rest} onClick={(e) => { sound.note(note, kind); onClick?.(e) }} />
}
