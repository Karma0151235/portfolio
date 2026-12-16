import type { Kv } from '@/visits/visits'

export const ROLES = ['Recruiter', 'Hiring manager', 'Founder, or building something', 'Engineer or designer', 'Student', 'Just having a look'] as const

export type Hello = { name: string; role: string; way: 'email' | 'phone' | 'none'; contact: string }

export const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)
export const validPhone = (v: string) => /^\+?[\d\s()-]{8,20}$/.test(v)

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max) : '')

/** a POST body, validated and trimmed; null when it isn't a hello */
export function parseHello(body: unknown): Hello | null {
  if (!body || typeof body !== 'object') return null
  const b = body as Record<string, unknown>
  const name = clean(b.name, 40), role = clean(b.role, 60), contact = clean(b.contact, 80)
  const way = b.way === 'email' || b.way === 'phone' ? b.way : 'none'
  if (!name && !role && way === 'none') return null
  if (way === 'email' && !validEmail(contact)) return null
  if (way === 'phone' && !validPhone(contact)) return null
  return { name, role, way, contact: way === 'none' ? '' : contact }
}

export const LIST = 'hello:list', KEEP = 500, PER_DAY = 5
/** hellos that may buzz the phone in a day, from everyone together */
const ALL_PER_DAY = 60

/**
 * Keep a hello for Stephen and tell his phone. A visitor may send a few a day; past that it is dropped quietly.
 * Kept privately in the store (never served back by any route); the newest KEEP are kept.
 */
export async function saveHello(kv: Kv | null, h: Hello, visitor: string, now: number, notify: (title: string, body: string) => Promise<unknown>) {
  if (kv) {
    const day = `hello:rate:${visitor}:${new Date(now).toISOString().slice(0, 10)}`
    const n = await kv.incr(day)
    if (n === 1) await kv.expire(day, 86_400)
    if (n > PER_DAY) return { status: 429, body: { ok: false } }
    const all = `hello:all:${new Date(now).toISOString().slice(0, 10)}`
    const m = await kv.incr(all)
    if (m === 1) await kv.expire(all, 2 * 86_400)
    if (m > ALL_PER_DAY) return { status: 429, body: { ok: false } }
    await kv.lpush(LIST, JSON.stringify({ t: now, ...h }))
    await kv.ltrim(LIST, 0, KEEP - 1)
  }
  const reach = h.way === 'none' ? 'No contact left' : `${h.way === 'email' ? 'Email' : 'Phone'}: ${h.contact}`
  await notify('Someone said hello', [h.name || 'No name', h.role || 'No role given', reach].join('\n')).catch(() => {})
  return { status: kv ? 200 : 503, body: { ok: !!kv } }
}
