import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { Kv } from '@/visits/visits'

/**
 * The visitors' book: a note left at the bell, with "sign the visitors' book" ticked, waits for Stephen to
 * approve it from the notification on his phone; only then does it appear in the Treasury. Emails, phone
 * numbers and links are always taken out first: the note field asks for an email, and the book is public.
 */
export type Entry = { t: number; text: string }
const PENDING_DAYS = 30, SHOWN = 30

export function redact(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '…')
    .replace(/\b(https?:\/\/|www\.)\S+/gi, '…')
    .replace(/\+?\d[\d\s().-]{6,}\d/g, '…')
    .replace(/\s+/g, ' ')
    .trim()
}

const sign = (id: string, secret: string) => createHmac('sha256', secret).update(`book:${id}`).digest('hex').slice(0, 32)
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

/** hold a note for approval; the link Stephen's Approve button calls, or null if nothing is left once redacted */
export async function offerEntry(kv: Kv, note: string, now: number, secret: string, base: string): Promise<string | null> {
  const text = redact(note)
  if (!text.replace(/[…\s.,!?]/g, '')) return null
  const id = randomBytes(9).toString('base64url')
  await kv.set(`book:pending:${id}`, { t: now, text } satisfies Entry, { ex: PENDING_DAYS * 86400 })
  return `${base}/api/book/approve?id=${id}&sig=${sign(id, secret)}`
}

export async function approveEntry(kv: Kv, id: string, sig: string, secret: string): Promise<'added' | 'already' | 'gone' | 'refused'> {
  if (!/^[\w-]{6,40}$/.test(id) || !same(sig, sign(id, secret))) return 'refused'
  const e = await kv.get<Entry>(`book:pending:${id}`)
  if (!e) return 'gone'
  if (!(await kv.set(`book:done:${id}`, 1, { ex: PENDING_DAYS * 86400, nx: true }))) return 'already'
  await kv.lpush('book', JSON.stringify(e))
  await kv.ltrim('book', 0, 199)
  return 'added'
}

export async function bookEntries(kv: Kv): Promise<Entry[]> {
  const raw = await kv.lrange('book', 0, SHOWN - 1)
  return raw.map((r) => (typeof r === 'string' ? JSON.parse(r) : r) as Entry)
}
