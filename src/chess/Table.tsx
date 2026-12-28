'use client'
import dynamic from 'next/dynamic'
import styles from './chess.module.css'

/** the board starts from the game saved in this browser, so it is only drawn there */
export const Table = dynamic(() => import('./Parlour').then((m) => m.Parlour), {
  ssr: false, loading: () => <div className={styles.room}><div className={styles.frame} data-empty="" /><div className={styles.side} /></div>,
})
