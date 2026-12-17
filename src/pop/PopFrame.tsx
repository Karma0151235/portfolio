'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useLayoutEffect } from 'react'
import { landed, popTo, shapeOf, slideTo } from './pop'

/**
 * Lets every in-site card link (marked data-pop) open its page out of itself, a previous/next link (data-slide) slide
 * sideways to its page, and tells a pop-up in flight that the
 * next page has committed so the browser can start growing it.
 */
export function PopFrame() {
  const path = usePathname()
  const router = useRouter()
  useLayoutEffect(() => { landed() }, [path])
  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element).closest?.('a[data-pop], a[data-slide]') as HTMLAnchorElement | null
      if (!a || a.target || a.origin !== location.origin) return
      e.preventDefault()
      const href = a.pathname + a.search + a.hash, dir = a.dataset.slide
      if (dir === 'next' || dir === 'prev') slideTo(router.push, href, dir)
      else popTo(router.push, href, shapeOf(a))
    }
    // capture: runs before Next's Link, which then sees the click handled and stands aside (its onClick, e.g. the note, still runs)
    document.addEventListener('click', click, true)
    return () => document.removeEventListener('click', click, true)
  }, [router])
  return null
}
