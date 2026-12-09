import { redis } from '@/server/redis'
import { recentVisits, recordVisit } from '@/visits/store'
import { isBot, parseVisitPost } from '@/visits/visits'

// the newest visits change with every visitor: never prerendered, briefly cached at the edge
export const dynamic = 'force-dynamic'

export async function GET() {
  const kv = redis()
  let visits: Awaited<ReturnType<typeof recentVisits>> = []
  try { if (kv) visits = await recentVisits(kv) } catch { visits = [] }
  return Response.json(visits, { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } })
}

export async function POST(req: Request) {
  if (isBot(req.headers.get('user-agent') ?? '')) return new Response(null, { status: 204 })
  const body = parseVisitPost(await req.json().catch(() => null))
  if (!body) return new Response(null, { status: 400 })
  const kv = redis()
  if (kv) { try { await recordVisit(kv, body.id, body.room, Date.now()) } catch { /* a lost visit is not worth an error */ } }
  return new Response(null, { status: 204 })
}
