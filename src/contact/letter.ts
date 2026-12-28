import { validEmail, validPhone } from '@/hello/answers'
import type { Kv } from '@/visits/visits'

export type Letter = { name: string; contact: string; way: 'email' | 'phone'; message: string }

export const MAX = 2000
/** an email address or a phone number, whichever they typed; null when it is neither */
export const wayOf = (v: string): Letter['way'] | null => (validEmail(v.trim()) ? 'email' : validPhone(v.trim()) ? 'phone' : null)

const line = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '')
/** the message keeps its line breaks */
const prose = (v: unknown) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, MAX) : '')

/** a POST body, validated and trimmed; null when there is nothing to send or no way to answer it */
export function parseLetter(body: unknown): Letter | null {
  if (!body || typeof body !== 'object') return null
  const b = body as Record<string, unknown>
  const name = line(b.name, 60), contact = line(b.contact, 120), message = prose(b.message), way = wayOf(contact)
  return message && way ? { name, contact, way, message } : null
}

export const LETTERS = 'letter:list'
const KEEP = 500, PER_DAY = 5, ALL_PER_DAY = 60

/**
 * Keep a letter for Stephen and tell him: each of `tell` is one way (his phone, his email) and says whether it got
 * there. The visitor is told "sent" only if the letter was kept or reached him; past the daily limit it is refused.
 */
export async function saveLetter(kv: Kv | null, l: Letter, visitor: string, now: number, tell: ((l: Letter) => Promise<boolean>)[]) {
  let kept = false
  if (kv) {
    try {
      const day = new Date(now).toISOString().slice(0, 10)
      for (const [k, max] of [[`letter:rate:${visitor}:${day}`, PER_DAY], [`letter:all:${day}`, ALL_PER_DAY]] as const) {
        const n = await kv.incr(k)
        if (n === 1) await kv.expire(k, 2 * 86_400)
        if (n > max) return { status: 429, body: { ok: false, reason: 'limited' } }
      }
      await kv.lpush(LETTERS, JSON.stringify({ t: now, ...l }))
      kept = true
      await kv.ltrim(LETTERS, 0, KEEP - 1)
    } catch { /* the store is down: the letter can still reach him the other ways */ }
  }
  const told = await Promise.all(tell.map((f) => f(l).catch(() => false)))
  const ok = kept || told.some(Boolean)
  return { status: ok ? 200 : 503, body: ok ? { ok } : { ok, reason: 'unavailable' } }
}
