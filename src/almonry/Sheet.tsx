'use client'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { useEffect, useRef, type Ref } from 'react'
import { paint } from './open'
import { sizeOf, turned, type Page } from './types'
import styles from './almonry.module.css'

/** a page of the file itself, drawn once it is on the screen, and again if it is turned or shown larger */
export function Sheet({ page, pdf, width, ref }: { page: Page; pdf: PDFDocumentProxy | null; width: number; ref?: Ref<HTMLCanvasElement> }) {
  const own = useRef<HTMLCanvasElement>(null), [w, h] = sizeOf(page), turn = turned(page.base, page.turn), n = page.n
  useEffect(() => {
    const c = own.current
    if (!c || !pdf) return
    let on = true
    const seen = new IntersectionObserver((e) => {
      if (!e.some((x) => x.isIntersecting)) return
      seen.disconnect()
      // sharp on this screen, but never so large a phone runs out of memory
      const px = Math.min(width * Math.min(2, window.devicePixelRatio || 1), Math.sqrt((14e6 * w) / h))
      paint(pdf, n, turn, c, px, () => on).then(() => { if (on) c.dataset.drawn = '' }, () => { if (on) c.dataset.failed = '' })
    }, { rootMargin: '300px' })
    seen.observe(c)
    return () => { on = false; seen.disconnect() }
  }, [pdf, n, turn, width, w, h])
  return <canvas ref={(el) => { own.current = el; if (typeof ref === 'function') ref(el); else if (ref) ref.current = el }} className={styles.canvas} style={{ aspectRatio: `${w} / ${h}` }} />
}
