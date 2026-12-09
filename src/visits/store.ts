import { appendRoom, type Kv, type Visit } from './visits'
import type { RoomId } from '@/home/plan'

const DAYS_90 = 90 * 24 * 3600
const KEEP = 50
const SHOWN = 6
/** posts one visit may make in an hour before it is ignored */
const POSTS_PER_HOUR = 40

export async function recordVisit(kv: Kv, id: string, room: RoomId | null, now: number): Promise<void> {
  const n = await kv.incr(`vr:${id}`)
  if (n === 1) await kv.expire(`vr:${id}`, 3600)
  if (n > POSTS_PER_HOUR) return
  const key = `visit:${id}`
  let v = await kv.get<Visit>(key)
  if (!v) {
    v = { t: now, rooms: [] }
    await kv.lpush('visits', id)
    await kv.ltrim('visits', 0, KEEP - 1)
  }
  if (room) v = appendRoom(v, room)
  await kv.set(key, v, { ex: DAYS_90 })
}

/** the newest visits, newest first */
export async function recentVisits(kv: Kv): Promise<Visit[]> {
  const ids = await kv.lrange('visits', 0, SHOWN - 1)
  if (!ids.length) return []
  const vs = await kv.mget<Visit>(...ids.map((i) => `visit:${i}`))
  return vs.filter((v): v is Visit => !!v)
}
