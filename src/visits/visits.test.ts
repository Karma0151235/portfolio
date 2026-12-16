import { appendRoom, isBot, parseVisitPost, roomFromPath, type Kv } from './visits'
import { shownVisits, recordVisit, visitStats } from './store'

/** an in-memory stand-in for the few Redis commands the store uses */
function fakeKv(): Kv & { data: Map<string, unknown> } {
  const data = new Map<string, unknown>()
  const list = (k: string) => (data.get(k) as string[] | undefined) ?? []
  return {
    data,
    async get<T>(k: string) { return (data.get(k) as T) ?? null },
    async set(k: string, v: unknown, o?: { ex?: number }) { data.set(k, v); if (o?.ex) data.set(`ttl:${k}`, o.ex); return 'OK' },
    async mget<T>(...ks: string[]) { return ks.map((k) => (data.get(k) as T) ?? null) },
    async lpush(k: string, v: string) { data.set(k, [v, ...list(k)]); return list(k).length },
    async ltrim(k: string, a: number, b: number) { data.set(k, list(k).slice(a, b + 1)); return 'OK' },
    async lrange(k: string, a: number, b: number) { return list(k).slice(a, b + 1) },
    async incr(k: string) { const n = ((data.get(k) as number) ?? 0) + 1; data.set(k, n); return n },
    async expire(k: string, sec: number) { data.set(`ttl:${k}`, sec); return 1 },
  }
}

describe('what a visit records', () => {
  it('knows a room from its path, and nothing else', () => {
    expect(roomFromPath('/projects/finintel')).toBe('projects')
    expect(roomFromPath('/song-school')).toBe('songschool')
    expect(roomFromPath('/')).toBeNull()
    expect(roomFromPath('/drawings')).toBeNull()
    expect(roomFromPath('/resume')).toBeNull()
  })

  it('tells crawlers and link previews from people', () => {
    expect(isBot('Mozilla/5.0 (compatible; Googlebot/2.1)')).toBe(true)
    expect(isBot('facebookexternalhit/1.1')).toBe(true)
    expect(isBot('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Safari/605.1.15')).toBe(false)
  })

  it('collapses a room opened twice in a row and keeps at most twelve', () => {
    let v = { t: 1, rooms: [] as never[] } as { t: number; rooms: import('@/home/plan').RoomId[] }
    v = appendRoom(appendRoom(v, 'projects'), 'projects')
    expect(v.rooms).toEqual(['projects'])
    for (let i = 0; i < 20; i++) v = appendRoom(v, i % 2 ? 'contact' : 'education')
    expect(v.rooms).toHaveLength(12)
  })

  it('accepts only a well-formed id and a known room', () => {
    expect(parseVisitPost({ id: 'abcdefghijklmnop' })).toEqual({ id: 'abcdefghijklmnop', room: null })
    expect(parseVisitPost({ id: 'abcdefghijklmnop', room: 'treasury' })).toEqual({ id: 'abcdefghijklmnop', room: 'treasury' })
    expect(parseVisitPost({ id: 'short' })).toBeNull()
    expect(parseVisitPost({ id: 'abcdefghijklmnop', room: 'cellar' })).toBeNull()
    expect(parseVisitPost({ id: 'abc def ghi jkl mno' })).toBeNull()
    expect(parseVisitPost(null)).toBeNull()
  })
})

describe('the visit store', () => {
  it('records when a visit began and the rooms in order', async () => {
    const kv = fakeKv()
    await recordVisit(kv, 'visit-number-7xx', null, 1000)
    await recordVisit(kv, 'visit-number-7xx', 'projects', 5000)
    await recordVisit(kv, 'visit-number-7xx', 'contact', 6000)
    expect(await shownVisits(kv)).toEqual([{ t: 1000, rooms: ['projects', 'contact'] }])
  })

  it('lets one address start only a few new visits an hour', async () => {
    const kv = fakeKv()
    for (let i = 0; i < 30; i++) await recordVisit(kv, `visit-number-${i}xx`, null, i, 'same-address')
    expect((kv.data.get('visits') as string[]).length).toBe(12)
  })

  it('keeps every visit: none expires, and thousands stay listed', async () => {
    const kv = fakeKv()
    for (let i = 0; i < 2100; i++) await recordVisit(kv, `visit-number-${i}xx`, 'projects', i)
    expect([...kv.data.keys()].filter((k) => k.startsWith('ttl:visit:'))).toEqual([])
    expect((kv.data.get('visits') as string[]).length).toBe(2000)
  })

  it('shows the newest three, and three of the older ones, so a visitor from months ago can still turn up', async () => {
    const kv = fakeKv()
    for (let i = 0; i < 40; i++) await recordVisit(kv, `visit-number-${i}xx`, null, i)
    const a = await shownVisits(kv, () => 0), b = await shownVisits(kv, () => 0.999)
    expect(a.map((v) => v.t).slice(0, 3)).toEqual([39, 38, 37])
    expect(a).toHaveLength(6); expect(b).toHaveLength(6)
    expect(new Set(a.map((v) => v.t)).size).toBe(6)
    expect(b.slice(3).map((v) => v.t)).not.toEqual(a.slice(3).map((v) => v.t))
    expect(Math.max(...a.slice(3).map((v) => v.t))).toBeLessThan(37)
  })

  it('shows them all when there are six or fewer', async () => {
    const kv = fakeKv()
    for (let i = 0; i < 4; i++) await recordVisit(kv, `visit-number-${i}xx`, null, i)
    expect((await shownVisits(kv)).map((v) => v.t)).toEqual([3, 2, 1, 0])
  })

  it('counts visitors in all, and today in Kuala Lumpur', async () => {
    const kv = fakeKv()
    const kl = (iso: string) => Date.parse(iso)
    await recordVisit(kv, 'visit-number-1xx', null, kl('2026-12-08T15:30:00Z')) // 11:30 pm on the 8th in KL
    await recordVisit(kv, 'visit-number-2xx', null, kl('2026-12-08T16:30:00Z')) // 12:30 am on the 9th
    await recordVisit(kv, 'visit-number-2xx', 'projects', kl('2026-12-08T16:40:00Z')) // same visitor: not counted again
    await recordVisit(kv, 'visit-number-3xx', null, kl('2026-12-09T03:00:00Z'))
    expect(await visitStats(kv, kl('2026-12-09T05:00:00Z'))).toEqual({ total: 3, today: 2 })
    expect(await visitStats(fakeKv(), 0)).toEqual({ total: 0, today: 0 })
  })

  it('stops listening to one visit that posts too much', async () => {
    const kv = fakeKv()
    for (let i = 0; i < 41; i++) await recordVisit(kv, 'visit-number-0xx', 'projects', i)
    await recordVisit(kv, 'visit-number-0xx', 'contact', 99) // the 42nd post: ignored
    expect((await kv.get<{ rooms: string[] }>('visit:visit-number-0xx'))!.rooms).toEqual(['projects'])
  })
})
