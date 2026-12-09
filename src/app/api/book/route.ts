import { bookEntries } from '@/bell/book'
import { redis } from '@/server/redis'

export const dynamic = 'force-dynamic'

/** the visitors' book: approved entries, newest first */
export async function GET() {
  const kv = redis()
  let entries: Awaited<ReturnType<typeof bookEntries>> = []
  try { if (kv) entries = await bookEntries(kv) } catch { entries = [] }
  return Response.json(entries, { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } })
}
