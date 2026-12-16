import { createHash } from 'node:crypto'
import { parseHello, saveHello } from '@/hello/answers'
import { redis } from '@/server/redis'

export const dynamic = 'force-dynamic'

/** for the daily limit only: a salted hash of the address, never the address itself */
function visitor(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown'
  return createHash('sha256').update(`${process.env.BELL_SALT ?? 'pf-bell'}:hello:${ip}`).digest('hex').slice(0, 32)
}

export async function POST(req: Request) {
  const h = parseHello(await req.json().catch(() => null))
  if (!h) return Response.json({ ok: false }, { status: 400 })
  const topic = process.env.NTFY_TOPIC ?? ''
  // ntfy: the title rides in a header (ASCII only); the visitor's words go in the body
  const notify = (title: string, body: string) => topic
    ? fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, { method: 'POST', headers: { Title: title, Tags: 'wave' }, body })
    : Promise.resolve()
  const r = await saveHello(redis(), h, visitor(req), Date.now(), notify)
  return Response.json(r.body, { status: r.status })
}
