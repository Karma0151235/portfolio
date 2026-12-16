import { appendRoom, type Kv, type Visit } from './visits'
import type { RoomId } from '@/home/plan'

/** visits listed for the plan to draw from; each is a few dozen bytes and never expires */
const KEEP = 2000
/** figures on the plan: the newest few, and the rest picked from everyone who came before */
const NEWEST = 3, SHOWN = 6
/** posts one visit may make in an hour before it is ignored */
const POSTS_PER_HOUR = 40

/** the day in Kuala Lumpur (UTC+8, no daylight saving), for "today" */
const klDay = (t: number) => new Date(t + 8 * 3600_000).toISOString().slice(0, 10)

/** new visitors one address may start in an hour (a script minting ids can't inflate the count past this) */
const NEW_PER_HOUR = 12

export async function recordVisit(kv: Kv, id: string, room: RoomId | null, now: number, from?: string): Promise<void> {
  const n = await kv.incr(`vr:${id}`)
  if (n === 1) await kv.expire(`vr:${id}`, 3600)
  if (n > POSTS_PER_HOUR) return
  const key = `visit:${id}`
  let v = await kv.get<Visit>(key)
  if (!v) {
    if (from) {
      const fresh = await kv.incr(`vn:${from}`)
      if (fresh === 1) await kv.expire(`vn:${from}`, 3600)
      if (fresh > NEW_PER_HOUR) return
    }
    v = { t: now, rooms: [] }
    await kv.lpush('visits', id)
    await kv.ltrim('visits', 0, KEEP - 1)
    await kv.incr('visits:total')
    const day = `visits:day:${klDay(now)}`
    if ((await kv.incr(day)) === 1) await kv.expire(day, 3 * 86400)
  }
  if (room) v = appendRoom(v, room)
  await kv.set(key, v)
}

/** the visits the plan shows: the newest three, then three of the older ones at random, newest first within each */
export async function shownVisits(kv: Kv, rng: () => number = Math.random): Promise<Visit[]> {
  const ids = await kv.lrange('visits', 0, KEEP - 1)
  if (!ids.length) return []
  const older = ids.slice(NEWEST), picked: number[] = []
  while (picked.length < Math.min(SHOWN - NEWEST, older.length)) {
    let i = Math.floor(rng() * older.length)
    while (picked.includes(i)) i = (i + 1) % older.length
    picked.push(i)
  }
  const chosen = [...ids.slice(0, NEWEST), ...picked.sort((a, b) => a - b).map((i) => older[i])]
  const vs = await kv.mget<Visit>(...chosen.map((i) => `visit:${i}`))
  return vs.filter((v): v is Visit => !!v)
}

/** how many have come: in all, and today in Kuala Lumpur */
export async function visitStats(kv: Kv, now: number): Promise<{ total: number; today: number }> {
  const [total, today] = await kv.mget<number>('visits:total', `visits:day:${klDay(now)}`)
  return { total: Number(total ?? 0), today: Number(today ?? 0) }
}
