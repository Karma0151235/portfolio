'use client'
import { useRef, useState } from 'react'
import { HEVY, type Clip } from '@/content/lifting'
import shelf from '@/repository/shelf.module.css'
import { sound } from '@/ui/sound'
import { day } from './log'
import { Panel } from './Panel'
import styles from './lifting.module.css'

/** Clips behind buttons: nothing of a film loads until its button is pressed, and then it grows out of the button. */
export function Clips({ clips }: { clips: Clip[] }) {
  const [open, setOpen] = useState<Clip | null>(null)
  const from = useRef<HTMLButtonElement>(null)
  return (
    <div className={styles.watch}>
      {clips.map((c, i) => (
        <button key={c.src} type="button" className={shelf.play} aria-haspopup="dialog" onClick={(e) => { from.current = e.currentTarget; sound.note(i, 'open'); setOpen(c) }}>▶ Watch {c.set}</button>
      ))}
      {open && (
        <Panel film from={() => from.current} onClose={() => { setOpen(null); from.current?.focus({ preventScroll: true }) }} title={open.set} eyebrow={`${day(open.day, 'short')} · ${open.code}`}>
          <video className={styles.film} src={open.src} style={{ aspectRatio: open.ratio }} autoPlay muted loop playsInline controls aria-label={`${open.set} kilograms, ${day(open.day)}`} />
          <p className={styles.filmNote}>Normal speed; the line follows the bar. I softened the background to keep other people out of it, and darkened the picture a little. <a href={HEVY}>My log on Hevy</a></p>
        </Panel>
      )}
    </div>
  )
}
