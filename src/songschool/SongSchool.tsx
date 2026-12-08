'use client'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import { useCallback, useState, useSyncExternalStore } from 'react'
import { HYMNS, type Hymn } from '@/ui/hymns'
import { piano } from '@/ui/piano'
import { levels, lid, musicOn, needle, sound, unlockAudio } from '@/ui/sound'
import { InstrumentSwitch } from './InstrumentSwitch'
import { LidReadout } from './LidReadout'
import { SLEEVES } from './sleeves'
import styles from './songschool.module.css'

const Turntable = dynamic(() => import('./Turntable'), { ssr: false })

const LABELS = Object.fromEntries(Object.entries(SLEEVES).map(([id, s]) => [id, s.img.src]))
const subscribeHymn = (cb: () => void) => piano.onHymn(cb)
const reducedQuery = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** what each record's accompaniment does, said plainly */
const FEEL: Record<NonNullable<Hymn['style']>, string> = { air: 'air', chorale: 'chorale', lullaby: 'lullaby', dance: 'dance' }

export function SongSchool() {
  const now = useSyncExternalStore(subscribeHymn, piano.hymn, () => HYMNS[0])
  const on = useSyncExternalStore(levels.subscribe, musicOn, () => false)
  const [flat, setFlat] = useState(false)
  const onFail = useCallback(() => setFlat(true), [])
  const [reduced] = useState(reducedQuery)

  /** play the record: the needle goes down, the sound comes on, and a shut lid opens to where it was left */
  const drop = () => {
    unlockAudio()
    if (!needle.down()) needle.set(true)
    if (levels.music() === 0) lid.reopen()
    if (!sound.enabled()) sound.set(true)
  }
  const put = (h: Hymn) => { piano.select(h.id); drop() }
  const sleeve = SLEEVES[now.id]

  return (
    <div className={styles.room}>
      <section className={styles.stage} aria-label="The turntable">
        {flat
          ? <div className={styles.flat} aria-hidden="true">{sleeve && <Image src={sleeve.img} alt="" className={styles.flatLabel} sizes="140px" />}</div>
          : <Turntable reduced={reduced} labels={LABELS} onFail={onFail} />}
        <LidReadout />
        <div className={styles.now} aria-live="polite">
          <span className="eyebrow">{on ? 'on the platter' : 'on the platter · stopped'}</span>
          <span className={styles.nowTitle}>{now.title}</span>
          <button type="button" className={styles.play} onClick={() => (on ? needle.set(false) : drop())}>
            {on ? 'lift the needle' : 'drop the needle'}
          </button>
          <InstrumentSwitch />
        </div>
      </section>

      <section className={styles.crate} aria-label="Records">
        <div className="eyebrow">The crate · {HYMNS.length} records</div>
        <ul className={styles.sleeves}>
          {HYMNS.map((h) => {
            const s = SLEEVES[h.id]
            const playing = h.id === now.id
            return (
              <li key={h.id} style={{ '--tone': h.colour } as React.CSSProperties}>
                <button type="button" className={`${styles.sleeve} ${playing ? styles.playing : ''}`} aria-pressed={playing} aria-label={h.title} onClick={() => put(h)}>
                  <span className={styles.art}>
                    {s && <Image src={s.img} alt={s.alt} placeholder="blur" sizes="(max-width: 760px) 44vw, 150px" />}
                  </span>
                  <span className={styles.sTitle}>{h.title}</span>
                  <span className={styles.sMeta}>{FEEL[h.style ?? 'air']}{playing ? ' · playing' : ''}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <div className={styles.how}>
          <div className="eyebrow">How it plays</div>
          <p>
            There are no recordings here. Each record is a published score in LilyPond, the plain-text notation music engravers
            use. LilyPond reads it; where the score has parts, the piano plays the alto, tenor and bass as written, and where it
            has only a tune, the site writes an accompaniment in the song&apos;s style (rocking chords for a lullaby, a bass and
            off-beats for a dance). It all plays live, on a piano, harp or organ synthesised in your browser. Drop in another score and it
            becomes a record.
          </p>
        </div>
        <p className={styles.credits}>
          Every tune is out of copyright; the scores come from Wikipedia (score markup CC BY-SA 4.0).
          Sleeves are public-domain pictures from Wikimedia Commons:{' '}
          {HYMNS.map((h, k) => SLEEVES[h.id] && (
            <span key={h.id}>
              <a href={SLEEVES[h.id].page} target="_blank" rel="noreferrer">{h.title}</a> ({SLEEVES[h.id].by}){k < HYMNS.length - 1 ? ', ' : '.'}
            </span>
          ))}
        </p>
      </section>
    </div>
  )
}
