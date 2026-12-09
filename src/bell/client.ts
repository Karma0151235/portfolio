import type { BellStatus } from './BellCard'

type Result = Exclude<BellStatus, 'sending'>
const LAST = 'pf.bell.last', EVERY = 120_000

async function post(body: object): Promise<Result> {
  try {
    const r = await fetch('/api/bell', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    const j = (await r.json()) as { sent?: boolean; reason?: string }
    return j.sent ? 'sent' : j.reason === 'limited' ? 'limited' : 'unavailable'
  } catch { return 'unavailable' }
}

/** ring: the server decides whether the phone buzzes; within two minutes of a buzz we already know it won't */
export async function ringBell(): Promise<Result> {
  try { if (Date.now() - Number(sessionStorage.getItem(LAST) ?? 0) < EVERY) return 'limited' } catch {}
  const r = await post({ kind: 'ring', page: 'home page' })
  if (r === 'sent') try { sessionStorage.setItem(LAST, String(Date.now())) } catch {}
  return r
}

/** a note; `book`: the visitor would like it in the visitors' book (Stephen approves it first) */
export const sendNote = (note: string, book = false) => post({ kind: 'note', note, book })
