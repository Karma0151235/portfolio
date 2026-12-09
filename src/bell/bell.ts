import type { Kv } from '@/visits/visits'

/**
 * The bell at the west door: a ring buzzes Stephen's phone through ntfy, and a note can follow. Limits keep a
 * bored visitor from buzzing it all afternoon: one ring and one note per visitor every two minutes, and thirty
 * notifications a day (UTC) from everyone together. Over a limit the bell still rings on screen; it just
 * doesn't claim to have buzzed anything.
 */
export const MAX_NOTE = 500
const EVERY = 120 // seconds between one visitor's rings (and, separately, notes)
const PER_DAY = 30

/** `approve`: a link the notification's Approve button calls (a note offered for the visitors' book) */
export type Message = { title: string; body: string; approve?: string }
export type BellResult = { status: number; body: { sent: boolean; reason?: 'limited' | 'unavailable' } }
type Env = { kv: Kv | null; topic: string; visitor: string; now: number; send: (m: Message) => Promise<boolean>; offer?: (note: string) => Promise<string | null> }

export const ringMessage = (page: string): Message => ({ title: 'Someone rang your bell', body: `From the ${page}.` })
export const noteMessage = (note: string): Message => ({ title: 'A note from the bell', body: note })

type Ask = { kind: 'ring'; page: string } | { kind: 'note'; note: string; book: boolean }
function parse(body: unknown): Ask | null {
  if (!body || typeof body !== 'object') return null
  const b = body as { kind?: unknown; page?: unknown; note?: unknown }
  if (b.kind === 'ring') return { kind: 'ring', page: typeof b.page === 'string' && /^[a-z ]{1,30}$/.test(b.page) ? b.page : 'site' }
  if (b.kind === 'note' && typeof b.note === 'string') {
    const note = b.note.trim()
    return note && note.length <= MAX_NOTE ? { kind: 'note', note, book: (b as { book?: unknown }).book === true } : null
  }
  return null
}

export async function handleBell(body: unknown, env: Env): Promise<BellResult> {
  const ask = parse(body)
  if (!ask) return { status: 400, body: { sent: false } }
  if (!env.topic || !env.kv) return { status: 200, body: { sent: false, reason: 'unavailable' } }
  const kv = env.kv
  // this visitor, this kind: once every two minutes
  if (!(await kv.set(`bell:${ask.kind}:${env.visitor}`, 1, { ex: EVERY, nx: true }))) return { status: 200, body: { sent: false, reason: 'limited' } }
  // everyone, today
  const day = `bell:day:${new Date(env.now).toISOString().slice(0, 10)}`
  const n = await kv.incr(day)
  if (n === 1) await kv.expire(day, 2 * 86400)
  if (n > PER_DAY) return { status: 200, body: { sent: false, reason: 'limited' } }
  let m = ask.kind === 'ring' ? ringMessage(ask.page) : noteMessage(ask.note)
  if (ask.kind === 'note' && ask.book && env.offer) {
    const approve = await env.offer(ask.note).catch(() => null)
    if (approve) m = { title: "A note for the visitors' book", body: `${ask.note}\n\nThey'd like it in the visitors' book. Approve to publish it (emails, numbers and links are taken out).`, approve }
  }
  const ok = await env.send(m).catch(() => false)
  return { status: 200, body: ok ? { sent: true } : { sent: false, reason: 'unavailable' } }
}
