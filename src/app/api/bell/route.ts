import { createHash } from 'node:crypto'
import { handleBell, type Message } from '@/bell/bell'
import { offerEntry } from '@/bell/book'
import { site } from '@/content/site'
import { redis } from '@/server/redis'

export const dynamic = 'force-dynamic'

/** who is ringing, for the limits only: a salted hash of their address, never the address itself */
function visitor(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown'
  return createHash('sha256').update(`${process.env.BELL_SALT ?? 'pf-bell'}:${ip}`).digest('hex').slice(0, 32)
}

/** ntfy: the title rides in a header (ASCII only), the text in the body; a visitors' book offer gets an Approve button */
async function send(topic: string, m: Message) {
  const headers: Record<string, string> = { Title: m.title, Tags: 'bell' }
  if (m.approve) headers.Actions = `http, Approve, ${m.approve}, method=POST, clear=true`
  const res = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, { method: 'POST', headers, body: m.body })
  return res.ok
}

export async function POST(req: Request) {
  const topic = process.env.NTFY_TOPIC ?? '', secret = process.env.BOOK_SECRET ?? '', kv = redis(), now = Date.now()
  const offer = kv && secret ? (note: string) => offerEntry(kv, note, now, secret, site.url) : undefined
  const r = await handleBell(await req.json().catch(() => null), { kv, topic, visitor: visitor(req), now, send: (m) => send(topic, m), offer })
  return Response.json(r.body, { status: r.status })
}
