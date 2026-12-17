'use client'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { useState } from 'react'
import styles from './footer.module.css'

type Props = { sheets: Record<string, string>; rev: string; name: string; email: string; links: Record<string, string>; resume: string | null }

export function FooterSheet({ sheets, rev, name, email, links, resume }: Props) {
  const path = usePathname()
  const [copied, setCopied] = useState(false)
  if (path === '/') return null
  const copy = async () => {
    try { await navigator.clipboard.writeText(email) } catch {}
    setCopied(true); setTimeout(() => setCopied(false), 1600)
  }
  return (
    <footer className={styles.foot}>
      <div className={styles.row}>
        <span className={styles.name}>{name}</span>
        <nav className={styles.links} aria-label="Elsewhere">
          <button type="button" onClick={copy} aria-live="polite" className={styles.copy}>
            <span className={styles.swap} data-done={copied || undefined}><span>copy email</span><span aria-hidden={!copied}>copied ✓</span></span>
          </button>
          {Object.entries(links).map(([k, href]) => <a key={k} href={href} target="_blank" rel="noopener noreferrer">{k}</a>)}
          {resume && <a href={resume}>Résumé</a>}
          <Link href="/privacy" data-pop>Privacy</Link>
        </nav>
      </div>
      <p className={styles.block}><span>{sheets[path] ?? 'Sheet'}</span><span>Drawn in Kuala Lumpur · {rev}</span></p>
    </footer>
  )
}
