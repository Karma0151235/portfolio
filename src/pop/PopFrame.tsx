'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useLayoutEffect } from 'react'
import { landed, popTo, shapeOf } from './pop'

/**
 * Lets every in-site card link (marked data-pop) open its page out of itself, and tells a pop-up in flight that the
 * next page has committed so the browser can start growing it.
 */
export function PopFrame() {
  const path = usePathname()
  const router = useRouter()
  useLayoutEffect(() => { landed() }, [path])
  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element).closest?.('a[data-pop]') as HTMLAnchorElement | null
      if (!a || a.target || a.origin !== location.origin) return
      e.preventDefault()
      const { rect, radius } = shapeOf(a)
      popTo(router.push, a.pathname + a.search + a.hash, rect, radius)
    }
    // capture: runs before Next's Link, which then sees the click handled and stands aside (its onClick, e.g. the note, still runs)
    document.addEventListener('click', click, true)
    return () => document.removeEventListener('click', click, true)
  }, [router])
  return null
}
