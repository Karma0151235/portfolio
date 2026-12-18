'use client'
import { useEffect } from 'react'
import { theme } from '@/ui/theme'
import { syncIcon } from './favicon'
import { spreading } from './spread'

/** keeps the tab icon in the page's theme: on arrival, and on any switch the ink didn't already carry into it */
export function ThemeIcon() {
  useEffect(() => {
    syncIcon(theme.get())
    return theme.subscribe((t) => { if (!spreading()) syncIcon(t) })
  }, [])
  return null
}
