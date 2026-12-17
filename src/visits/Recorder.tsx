'use client'
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { isBot, roomFromPath } from './visits'
import { noteRoom } from './roomsSeen'

const ID = 'pf.visit', STARTED = 'pf.visit.started', ME = 'pf.me'

/** the owner's own browser, marked by visiting /?me (and unmarked by /?me=0), and automated browsers are never recorded */
function skipped(): boolean {
  try {
    const me = new URLSearchParams(window.location.search).get('me')
    if (me === '0') localStorage.removeItem(ME)
    else if (me !== null) localStorage.setItem(ME, '1')
    if (localStorage.getItem(ME) === '1') return true
  } catch { return true }
  return !!navigator.webdriver || isBot(navigator.userAgent)
}

const send = (body: object) => { void fetch('/api/visits', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {}) }

/**
 * Records this visit for the people on the plan: when it began (once per tab) and each room as it is opened.
 * Only that: no address, no browser details, nothing that says who.
 */
export function Recorder() {
  const path = usePathname()
  const last = useRef<string | null>(null)
  useEffect(() => {
    const here = roomFromPath(path)
    if (here) noteRoom(here)
    if (skipped()) return
    let id: string
    try {
      id = sessionStorage.getItem(ID) ?? crypto.randomUUID().replace(/-/g, '')
      sessionStorage.setItem(ID, id)
      if (!sessionStorage.getItem(STARTED)) { sessionStorage.setItem(STARTED, '1'); send({ id }) }
    } catch { return }
    const room = roomFromPath(path)
    if (room && room !== last.current) { last.current = room; send({ id, room }) }
  }, [path])
  return null
}
