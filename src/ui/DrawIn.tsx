'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'

/** Marks its wrapper `data-drawn` once a third of it is visible (on load or on scroll); CSS does the drawing. */
export function DrawIn({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [drawn, setDrawn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') { setDrawn(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setDrawn(true); io.disconnect() } }, { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <span ref={ref} className={className} data-drawn={drawn || undefined}>{children}</span>
}
