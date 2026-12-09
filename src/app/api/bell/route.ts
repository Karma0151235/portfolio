import { createHash } from 'node:crypto'
import { handleBell, type Message } from '@/bell/bell'
import { redis } from '@/server/redis'

export const dynamic = 'force-dynamic'

/** who is ringing, for the limits only: a salted hash of their address, never the address itself */
function visitor(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown'
  return createHash('sha256').update(`${process.env.BELL_SALT ?? 'pf-bell'}:${ip}`).digest('hex').slice(0, 32)
}

/** ntfy: the title rides in a header (ASCII only), the text in the body */
async function send(topic: string, m: Message) {
  const res = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, { method: 'POST', headers: { Title: m.title, Tags: 'bell' }, body: m.body })
  return res.ok
}

export async function POST(req: Request) {
  const topic = process.env.NTFY_TOPIC ?? ''
  const r = await handleBell(await req.json().catch(() => null), { kv: redis(), topic, visitor: visitor(req), now: Date.now(), send: (m) => send(topic, m) })
  return Response.json(r.body, { status: r.status })
}
