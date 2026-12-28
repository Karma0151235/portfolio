'use client'
import dynamic from 'next/dynamic'
import styles from './almonry.module.css'

/** the editor works on files in the browser, so it is only loaded there */
export const Bench = dynamic(() => import('./Almonry').then((m) => m.Almonry), { ssr: false, loading: () => <div className={styles.start} /> })
