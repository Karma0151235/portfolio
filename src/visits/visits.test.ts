import { appendRoom, isBot, parseVisitPost, roomFromPath, type Kv } from './visits'
import { recentVisits, recordVisit } from './store'

/** an in-memory stand-in for the few Redis commands the store uses */
function fakeKv(): Kv & { data: Map<string, unknown> } {
  const data = new Map<string, unknown>()
  const list = (k: string) => (data.get(k) as string[] | undefined) ?? []
  return {
    data,
    async get<T>(k: string) { return (data.get(k) as T) ?? null },
    async set(k: string, v: unknown) { data.set(k, v); return 'OK' },
    async mget<T>(...ks: string[]) { return ks.map((k) => (data.get(k) as T) ?? null) },
    async lpush(k: string, v: string) { data.set(k, [v, ...list(k)]); return list(k).length },
    async ltrim(k: string, a: number, b: number) { data.set(k, list(k).slice(a, b + 1)); return 'OK' },
    async lrange(k: string, a: number, b: number) { return list(k).slice(a, b + 1) },
    async incr(k: string) { const n = ((data.get(k) as number) ?? 0) + 1; data.set(k, n); return n },
    async expire() { return 1 },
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
  it('records when a visit began and the rooms in order, and gives back the newest six', async () => {
    const kv = fakeKv()
    for (let i = 0; i < 8; i++) await recordVisit(kv, `visit-number-${i}xx`, null, 1000 + i)
    await recordVisit(kv, 'visit-number-7xx', 'projects', 5000)
    await recordVisit(kv, 'visit-number-7xx', 'contact', 6000)
    const recent = await recentVisits(kv)
    expect(recent).toHaveLength(6)
    expect(recent[0]).toEqual({ t: 1007, rooms: ['projects', 'contact'] })
    expect(recent[5].t).toBe(1002)
  })

  it('keeps only the latest fifty visits listed', async () => {
    const kv = fakeKv()
    for (let i = 0; i < 60; i++) await recordVisit(kv, `visit-number-${i}xx`, null, i)
    expect((kv.data.get('visits') as string[]).length).toBe(50)
  })

  it('stops listening to one visit that posts too much', async () => {
    const kv = fakeKv()
    for (let i = 0; i < 41; i++) await recordVisit(kv, 'visit-number-0xx', 'projects', i)
    await recordVisit(kv, 'visit-number-0xx', 'contact', 99) // the 42nd post: ignored
    expect((await kv.get<{ rooms: string[] }>('visit:visit-number-0xx'))!.rooms).toEqual(['projects'])
  })
})
