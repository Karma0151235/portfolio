'use client'
import { useEffect } from 'react'
import { theme } from '@/ui/theme'
import { syncIcon } from './favicon'
import { spreading } from './spread'

/**
 * Keeps the tab icon in the page's theme: on arrival, on any switch the ink didn't already carry into it, and after
 * every page change, which puts the site's own (light) icons back in the head.
 */
export function ThemeIcon() {
  useEffect(() => {
    syncIcon(theme.get())
    const off = theme.subscribe((t) => { if (!spreading()) syncIcon(t) })
    const ours = (n: Node) => n instanceof HTMLLinkElement && /\bicon\b/.test(n.rel) && !n.href.startsWith('data:')
    const mo = new MutationObserver((ms) => {
      if (!spreading() && ms.some((m) => [...m.addedNodes].some(ours) || (m.type === 'attributes' && ours(m.target)))) syncIcon(theme.get())
    })
    mo.observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] })
    // back from another tab or the back-forward cache, the browser may show the icon it kept: give it ours again
    const again = () => { if (!spreading() && document.visibilityState === 'visible') syncIcon(theme.get()) }
    document.addEventListener('visibilitychange', again)
    addEventListener('pageshow', again)
    return () => { off(); mo.disconnect(); document.removeEventListener('visibilitychange', again); removeEventListener('pageshow', again) }
  }, [])
  return null
}
