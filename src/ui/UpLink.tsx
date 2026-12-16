'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { popBack } from '@/pop/pop'
import { sound } from './sound'

/** up one level (a story back to its room): the page shrinks back into the card it was opened from */
export function UpLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const router = useRouter()
  return (
    <Link href={href} className={className} onClick={(e) => {
      sound.note(0, 'back')
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
      e.preventDefault(); popBack(router.push, href)
    }}>{children}</Link>
  )
}
