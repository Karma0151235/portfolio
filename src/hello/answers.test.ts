import { parseHello, saveHello } from './answers'

const memKv = () => {
  const m = new Map<string, unknown>(), lists = new Map<string, string[]>()
  return {
    lists,
    get: async (k: string) => (m.get(k) ?? null) as never, set: async (k: string, v: unknown) => { m.set(k, v) },
    mget: async () => [], incr: async (k: string) => { const n = ((m.get(k) as number) ?? 0) + 1; m.set(k, n); return n },
    expire: async () => 1, lpush: async (k: string, v: string) => { const l = lists.get(k) ?? []; l.unshift(v); lists.set(k, l); return l.length },
    ltrim: async (k: string, a: number, b: number) => { lists.set(k, (lists.get(k) ?? []).slice(a, b + 1)) }, lrange: async () => [],
  }
}

describe('parseHello', () => {
  it('accepts a name, a role and a valid way to reach them', () => {
    expect(parseHello({ name: ' Aisha ', role: 'Recruiter', way: 'email', contact: 'a@b.co' })).toEqual({ name: 'Aisha', role: 'Recruiter', way: 'email', contact: 'a@b.co' })
  })
  it('refuses a bad email or phone, and an empty hello', () => {
    expect(parseHello({ name: 'A', way: 'email', contact: 'nope' })).toBeNull()
    expect(parseHello({ name: 'A', way: 'phone', contact: '12' })).toBeNull()
    expect(parseHello({})).toBeNull()
  })
  it('drops the contact when they chose not to leave one', () => {
    expect(parseHello({ name: 'A', way: 'none', contact: 'x@y.zz' })?.contact).toBe('')
  })
})

describe('saveHello', () => {
  it('keeps it privately, tells the phone, and stops after five a day', async () => {
    const kv = memKv(), sent: string[] = []
    const h = { name: 'Aisha', role: 'Recruiter', way: 'email' as const, contact: 'a@b.co' }
    for (let i = 0; i < 5; i++) expect((await saveHello(kv, h, 'v', 0, async (_t, b) => sent.push(b))).status).toBe(200)
    expect((await saveHello(kv, h, 'v', 0, async (_t, b) => sent.push(b))).status).toBe(429)
    expect(kv.lists.get('hello:list')).toHaveLength(5)
    expect(sent[0]).toContain('Email: a@b.co')
  })
})
