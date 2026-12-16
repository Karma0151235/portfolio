'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { popBack } from '@/pop/pop'
import { useEffect, type ReactNode } from 'react'
import { ROOMS, type RoomId } from './plan'
import { sound } from '@/ui/sound'

/**
 * The room a visitor is leaving, handed to the plan by the link itself. The plan can't read ?from= while it renders
 * during a client navigation (the URL changes only after the new page commits), so without this it never knew where
 * to climb out from and played the intro instead.
 */
let leaving: RoomId | null = null
export function takeReturn(): RoomId | null { const r = leaving; leaving = null; return r }

/** the model's code, fetched while the visitor reads, so the climb out starts at once */
let warmed = false
function warm() {
  if (warmed) return
  warmed = true
  void import('./Model').catch(() => { warmed = false })
}

/** "← plan": back to the model, climbing out of this room */
export function PlanLink({ room, className, note, children }: { room?: string; className?: string; note?: number; children: ReactNode }) {
  const id = ROOMS.find((r) => r.id === room)?.id ?? null
  const router = useRouter()
  useEffect(() => {
    if (!id) return
    const ric = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 1200))
    const cancel = window.cancelIdleCallback ?? clearTimeout
    const h = ric(warm)
    return () => cancel(h as number)
  }, [id])
  return (
    <Link href={id ? `/?from=${id}` : '/'} className={className} onPointerEnter={warm} onFocus={warm}
      onClick={(e) => {
        if (note !== undefined) sound.note(note, 'back')
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
        leaving = id
        // the mirror of going in: this page shrinks back to the room's size on the plan, then the camera climbs out
        const home = id && ROOMS.find((r) => r.id === id)
        if (home && location.pathname === home.href) { e.preventDefault(); popBack(router.push, `/?from=${id}`, { toPlan: true, ms: 560 }) }
      }}>
      {children}
    </Link>
  )
}
