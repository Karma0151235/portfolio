'use client'
import { useState } from 'react'
import { repository } from '@/content'
import type { RepoItem } from '@/content/types'
import { Plate } from './Plate'
import styles from './shelf.module.css'

function Product({ p }: { p: RepoItem }) {
  const [play, setPlay] = useState(false)
  return (
    <li className={`${styles.item} ${p.embed ? styles.wide : ''}`}>
      {p.embed ? (
        <div className={styles.embed}>
          {play ? <iframe src={p.embed} title={`${p.title}, playable`} allowFullScreen />
            : <button className={styles.play} onClick={() => setPlay(true)}>▶ Play {p.title}</button>}
        </div>
      ) : (
        <div className={styles.plate}><Plate seed={p.slug} /></div>
      )}
      <div className={styles.meta}><span>{p.year}</span><span>{p.tags.join(' · ')}</span></div>
      <h3 className={styles.title}>{p.title}</h3>
      <p className={styles.blurb}>{p.blurb}</p>
      <div className={styles.links}>
        {p.link && <a href={p.link} target="_blank" rel="noreferrer">Open ↗</a>}
        {p.repo && (p.repoPrivate ? <span className={styles.private}>Private repository</span> : <a href={p.repo} target="_blank" rel="noreferrer">Repo ↗</a>)}
      </div>
    </li>
  )
}

export function Shelf() {
  return (
    <>
      <section className={styles.shelf} aria-labelledby="essays">
        <h2 id="essays" className={styles.h}>Essays</h2>
        <ol className={styles.essays} aria-label="Essays">
          {repository.essays.map((e, i) => (
            <li key={e.slug} className={styles.essay}>
              <span className={styles.folio}>FOLIO {String(i + 1).padStart(2, '0')}</span>
              <a className={styles.et} href={e.pdf} target="_blank" rel="noreferrer">{e.title} <span aria-hidden>↗</span></a>
              <span className={styles.ed}>{e.dek}</span>
              <span className={styles.em}>{e.course} · St. Paul’s Theological College · {e.date} · PDF, {e.pages} pp.</span>
            </li>
          ))}
        </ol>
      </section>
      <section className={styles.shelf} aria-labelledby="products">
        <h2 id="products" className={styles.h}>Products</h2>
        <p className={styles.note}>Everything else I&apos;ve built: coursework, experiments, side projects.</p>
        <ul className={styles.grid} aria-label="Products">{repository.products.map((p) => <Product key={p.slug} p={p} />)}</ul>
      </section>
    </>
  )
}
