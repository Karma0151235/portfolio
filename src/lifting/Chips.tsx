'use client'
import { useRef } from 'react'
import tt from '@/rooms/turntable.module.css'
import { usePill } from '@/ui/usePill'
import styles from './lifting.module.css'

/** the site's chips, with the pill that slides under the chosen one */
export function Chips({ names, at, onPick, label }: { names: string[]; at: number; onPick: (i: number) => void; label: string }) {
  const bar = useRef<HTMLDivElement>(null)
  const pill = usePill(bar, at)
  return (
    <div className={`${tt.chips} ${styles.chips}`} role="toolbar" aria-label={label} ref={bar}>
      {pill && <span className={tt.pill} style={pill} aria-hidden="true" />}
      {names.map((n, i) => <button key={n} type="button" className={tt.chip} aria-pressed={i === at} onClick={() => onPick(i)}>{n}</button>)}
    </div>
  )
}
