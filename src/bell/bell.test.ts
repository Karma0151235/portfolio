import { handleBell, MAX_NOTE, type Message } from './bell'
import type { Kv } from '@/visits/visits'

/** an in-memory Redis with expiry against a clock the test moves */
function fakeKv(clock: { now: number }): Kv {
  const data = new Map<string, { v: unknown; until: number }>()
  const live = (k: string) => { const e = data.get(k); if (e && e.until <= clock.now) data.delete(k); return data.get(k) }
  return {
    async get<T>(k: string) { return (live(k)?.v as T) ?? null },
    async set(k: string, v: unknown, o?: { ex?: number; nx?: boolean }) {
      if (o?.nx && live(k)) return null
      data.set(k, { v, until: o?.ex ? clock.now + o.ex * 1000 : Infinity }); return 'OK'
    },
    async mget<T>(...ks: string[]) { return ks.map((k) => (live(k)?.v as T) ?? null) },
    async lpush() { return 0 }, async ltrim() { return 'OK' }, async lrange() { return [] },
    async incr(k: string) { const n = ((live(k)?.v as number) ?? 0) + 1; data.set(k, { v: n, until: live(k)?.until ?? Infinity }); return n },
    async expire(k: string, s: number) { const e = live(k); if (e) e.until = clock.now + s * 1000; return 1 },
  }
}

describe('the bell', () => {
  let clock: { now: number }, kv: Kv, sent: Message[]
  const env = (over: Partial<Parameters<typeof handleBell>[1]> = {}) => ({ kv, topic: 'pf-bell-test', visitor: 'v1', now: clock.now, send: async (m: { title: string; body: string }) => { sent.push(m); return true }, ...over })
  beforeEach(() => { clock = { now: Date.parse('2026-12-09T06:00:00Z') }; kv = fakeKv(clock); sent = [] })

  it('rings the phone: someone rang, and from which page', async () => {
    const r = await handleBell({ kind: 'ring', page: 'home page' }, env())
    expect(r).toEqual({ status: 200, body: { sent: true } })
    expect(sent).toEqual([{ title: 'Someone rang your bell', body: 'From the home page.' }])
  })

  it('rings the phone once per visitor every two minutes, however often they pull', async () => {
    await handleBell({ kind: 'ring', page: 'home page' }, env())
    for (let i = 0; i < 9; i++) expect((await handleBell({ kind: 'ring', page: 'home page' }, env())).body).toEqual({ sent: false, reason: 'limited' })
    expect(sent).toHaveLength(1)
    clock.now += 121_000
    expect((await handleBell({ kind: 'ring', page: 'home page' }, env({ now: clock.now }))).body).toEqual({ sent: true })
  })

  it('stops at thirty notifications in a day, whoever is ringing', async () => {
    for (let i = 0; i < 30; i++) await handleBell({ kind: 'ring', page: 'home page' }, env({ visitor: `v${i}` }))
    expect((await handleBell({ kind: 'ring', page: 'home page' }, env({ visitor: 'v-late' }))).body).toEqual({ sent: false, reason: 'limited' })
    expect(sent).toHaveLength(30)
  })

  it('sends a note after a ring: its own limit, not the ring\'s', async () => {
    await handleBell({ kind: 'ring', page: 'home page' }, env())
    const r = await handleBell({ kind: 'note', note: 'Loved the plan. Free for a chat? a@b.co' }, env())
    expect(r.body).toEqual({ sent: true })
    expect(sent[1]).toEqual({ title: 'A note from the bell', body: 'Loved the plan. Free for a chat? a@b.co' })
    expect((await handleBell({ kind: 'note', note: 'again' }, env())).body).toEqual({ sent: false, reason: 'limited' })
  })

  it('refuses an empty or overlong note, and anything that is not a ring or a note', async () => {
    expect((await handleBell({ kind: 'note', note: '   ' }, env())).status).toBe(400)
    expect((await handleBell({ kind: 'note', note: 'x'.repeat(MAX_NOTE + 1) }, env())).status).toBe(400)
    expect((await handleBell({ kind: 'toll' }, env())).status).toBe(400)
    expect((await handleBell(null, env())).status).toBe(400)
    expect(sent).toHaveLength(0)
  })

  it('says it could not send, and sends nothing, without a topic or a store', async () => {
    expect((await handleBell({ kind: 'ring', page: 'home page' }, env({ topic: '' }))).body).toEqual({ sent: false, reason: 'unavailable' })
    expect((await handleBell({ kind: 'ring', page: 'home page' }, env({ kv: null }))).body).toEqual({ sent: false, reason: 'unavailable' })
    expect(sent).toHaveLength(0)
  })

  it('says so when ntfy itself fails', async () => {
    expect((await handleBell({ kind: 'ring', page: 'home page' }, env({ send: async () => false }))).body).toEqual({ sent: false, reason: 'unavailable' })
  })
  it('offers a note for the visitors\' book only when the visitor ticked it, with an Approve button', async () => {
    const offered: string[] = []
    const offer = async (n: string) => { offered.push(n); return 'https://site.test/api/book/approve?id=abc&sig=1' }
    await handleBell({ kind: 'note', note: 'Private hello' }, env({ offer }))
    expect(offered).toEqual([])
    expect(sent[0]).toEqual({ title: 'A note from the bell', body: 'Private hello' })
    clock.now += 121_000
    await handleBell({ kind: 'note', note: 'Lovely plan', book: true }, env({ offer, now: clock.now }))
    expect(offered).toEqual(['Lovely plan'])
    expect(sent[1].title).toBe('A note for the visitors\' book')
    expect(sent[1].body).toContain('Lovely plan')
    expect(sent[1].approve).toBe('https://site.test/api/book/approve?id=abc&sig=1')
  })
})
