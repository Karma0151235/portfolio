'use client'
import { useEffect, useState } from 'react'
import type { Outcome } from '@/content/types'
import { Outcomes } from '@/ui/Outcomes'
import type { Visit } from './visits'

export type Visits = { visits: Visit[]; total: number; today: number }

/** one request per page load, shared by everything that shows visitors; a failure is simply no visitors */
let pending: Promise<Visits | null> | null = null
export function loadVisits(): Promise<Visits | null> {
  pending ??= fetch('/api/visits')
    .then((r) => (r.ok ? r.json() : null))
    .then((b: unknown) => {
      const v = b as Partial<Visits> | null
      return v && Array.isArray(v.visits) ? { visits: v.visits, total: Number(v.total) || 0, today: Number(v.today) || 0 } : null
    })
    .catch(() => null)
  return pending
}
export const resetVisits = () => { pending = null }

export function useVisits(): Visits | null {
  const [v, setV] = useState<Visits | null>(null)
  useEffect(() => {
    let live = true
    void loadVisits().then((x) => { if (live) setV(x) })
    return () => { live = false }
  }, [])
  return v
}

/** the home page's caption line: "412 VISITORS · 3 TODAY", or nothing before anyone has come */
export function VisitorCount() {
  const v = useVisits()
  if (!v || v.total <= 0) return null
  return <>{`${v.total} VISITOR${v.total === 1 ? '' : 'S'}${v.today > 0 ? ` · ${v.today} TODAY` : ''}`}<br /></>
}

/** the Tracing Floor's numbers, with the visitors last */
export function VisitorOutcomes({ items }: { items: Outcome[] }) {
  const v = useVisits()
  return <Outcomes items={[...items, { value: v ? v.total : '—', caption: 'visitors so far; their figures still walk the plan' }]} />
}
