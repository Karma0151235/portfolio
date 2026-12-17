'use client'
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { noteWander } from './wander'

/** notes, for the hello, that this tab has been somewhere other than the plan */
export function Wandered() {
  const path = usePathname()
  useEffect(() => { noteWander(path) }, [path])
  return null
}
