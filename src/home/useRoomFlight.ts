'use client'
import { useCallback, useRef, useState } from 'react'
import type { RoomId } from './plan'

/** One flight at a time: a second click mid-flight is ignored rather than queued. */
export function useRoomFlight() {
  const flying = useRef<RoomId | null>(null)
  const [state, setState] = useState<'idle' | 'flying'>('idle')
  const start = useCallback((id: RoomId) => {
    if (flying.current) return false
    flying.current = id; setState('flying'); return true
  }, [])
  const reset = useCallback(() => { flying.current = null; setState('idle') }, [])
  return { state, start, reset, room: flying }
}
