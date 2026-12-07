'use client'
import { useState } from 'react'

/** Copies the address and pulses to confirm, without leaving the page. */
export function CopyEmail({ email }: { email: string }) {
  const [done, setDone] = useState(false)
  return (
    <button type="button" className="press" style={{ all: 'unset', cursor: 'pointer', font: '500 18px var(--sans)', letterSpacing: '-.02em' }}
      onClick={async () => { try { await navigator.clipboard.writeText(email) } catch {} setDone(true); setTimeout(() => setDone(false), 1400) }}>
      {done ? 'Copied ✓' : email}
    </button>
  )
}
