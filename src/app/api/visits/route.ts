import { createHash } from 'node:crypto'
import { redis } from '@/server/redis'
import { recordVisit, shownVisits, visitStats } from '@/visits/store'
import { isBot, parseVisitPost } from '@/visits/visits'

// the visits shown change with every visitor: never prerendered, briefly cached at the edge
export const dynamic = 'force-dynamic'

export async function GET() {
  const kv = redis()
  let body: { visits: Awaited<ReturnType<typeof shownVisits>>; total: number; today: number } = { visits: [], total: 0, today: 0 }
  try { if (kv) { const [visits, stats] = await Promise.all([shownVisits(kv), visitStats(kv, Date.now())]); body = { visits, ...stats } } } catch { /* the plan draws no one */ }
  return Response.json(body, { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } })
}

/** for the new-visitor limit only: a salted hash of the address, never the address itself */
function address(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown'
  return createHash('sha256').update(`${process.env.BELL_SALT ?? 'pf-bell'}:visit:${ip}`).digest('hex').slice(0, 32)
}

export async function POST(req: Request) {
  if (isBot(req.headers.get('user-agent') ?? '')) return new Response(null, { status: 204 })
  const body = parseVisitPost(await req.json().catch(() => null))
  if (!body) return new Response(null, { status: 400 })
  const kv = redis()
  if (kv) { try { await recordVisit(kv, body.id, body.room, Date.now(), address(req)) } catch { /* a lost visit is not worth an error */ } }
  return new Response(null, { status: 204 })
}
