import { approveEntry } from '@/bell/book'
import { redis } from '@/server/redis'

export const dynamic = 'force-dynamic'

const SAID = { added: "Added to the visitors' book.", already: "It's already in the visitors' book.", gone: 'That note has lapsed (offers last 30 days).', refused: 'Not a valid approval.' }

/** called by the Approve button on the notification (POST only, so a link preview can never approve anything) */
export async function POST(req: Request) {
  const q = new URL(req.url).searchParams, kv = redis(), secret = process.env.BOOK_SECRET ?? ''
  const r = kv && secret ? await approveEntry(kv, q.get('id') ?? '', q.get('sig') ?? '', secret).catch(() => 'gone' as const) : 'refused'
  return new Response(SAID[r], { status: r === 'refused' ? 403 : r === 'gone' ? 410 : 200, headers: { 'content-type': 'text/plain; charset=utf-8' } })
}
