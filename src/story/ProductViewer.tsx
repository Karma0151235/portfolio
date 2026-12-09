'use client'
import { useLayoutEffect, useRef, useState } from 'react'
import type { Media } from '@/content/types'
import styles from './viewer.module.css'
import { sound } from '@/ui/sound'

type Tab = 'live' | 'video' | 'post'
const LABEL: Record<Tab, string> = { live: 'Live', video: 'Video', post: 'Post' }
const CTA: Record<Tab, string> = { live: 'Load the live site', video: 'Play the demo', post: 'Open the post' }

export function ProductViewer({ media, title }: { media: Media; title: string }) {
  const tabs = (['live', 'video', 'post'] as Tab[]).filter((t) => media[t])
  const [tab, setTab] = useState<Tab | undefined>(tabs[0])
  const [loaded, setLoaded] = useState<Partial<Record<Tab, boolean>>>({})
  const [ready, setReady] = useState(false)
  const bar = useRef<HTMLDivElement>(null)
  const [pill, setPill] = useState({ x: 0, w: 0 })

  useLayoutEffect(() => {
    const el = bar.current?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth })
  }, [tab])

  if (!tab && !media.repo && !media.proof) return null
  const src = tab === 'live' ? media.live : tab === 'video' ? `https://www.youtube-nocookie.com/embed/${media.video}?autoplay=1&rel=0` : undefined
  const host = tab === 'live' && media.live ? new URL(media.live).host : tab === 'video' ? 'youtube.com' : 'linkedin.com'

  return (
    <section className={styles.viewer} aria-label={`${title}, try it`}>
      <div className={styles.bar}>
        <div className={styles.tabs} role="tablist" ref={bar}>
          <span className={styles.pill} style={{ transform: `translateX(${pill.x}px)`, width: pill.w }} aria-hidden="true" />
          {tabs.map((t) => (
            <button key={t} role="tab" aria-selected={t === tab} className={styles.tab} onClick={() => { setTab(t); setReady(false) }}>{LABEL[t]}</button>
          ))}
        </div>
        <span className={`mono ${styles.host}`}>{tab ? host : ''}</span>
        {media.proof && <a className={styles.repo} href={media.proof} target="_blank" rel="noreferrer">Proof of use ↗</a>}
        {media.repo && (media.repoPrivate
          ? <span className={styles.private}>Private repository</span>
          : <a className={styles.repo} href={media.repo} target="_blank" rel="noreferrer">Repo ↗</a>)}
      </div>
      {tab && (
        <div className={styles.frame}>
          {tab === 'post' ? (
            <div className={styles.poster}>
              <a className={styles.cta} href={media.post} target="_blank" rel="noreferrer">{CTA.post} ↗</a>
            </div>
          ) : loaded[tab] ? (
            <>
              {!ready && <div className={styles.skeleton} aria-hidden="true" />}
              <iframe key={tab} src={src} title={`${title}, ${LABEL[tab].toLowerCase()}`} onLoad={() => setReady(true)}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen" loading="lazy" />
            </>
          ) : (
            <div className={styles.poster}>
              <button className={styles.cta} onClick={() => { sound.note(tabs.indexOf(tab), 'load'); setLoaded((l) => ({ ...l, [tab]: true })) }}>
                {tab === 'video' ? '▶ ' : ''}{CTA[tab]}
              </button>
              <span className={`mono ${styles.note}`}>{tab === 'live' ? 'runs the real product in this frame' : 'loads from YouTube'}</span>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
