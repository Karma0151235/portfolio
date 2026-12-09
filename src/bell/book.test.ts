import { approveEntry, bookEntries, offerEntry, redact } from './book'
import type { Kv } from '@/visits/visits'

function fakeKv(): Kv {
  const data = new Map<string, unknown>()
  const list = (k: string) => (data.get(k) as string[] | undefined) ?? []
  return {
    async get<T>(k: string) { return (data.get(k) as T) ?? null },
    async set(k: string, v: unknown, o?: { nx?: boolean }) { if (o?.nx && data.has(k)) return null; data.set(k, v); return 'OK' },
    async mget<T>(...ks: string[]) { return ks.map((k) => (data.get(k) as T) ?? null) },
    async lpush(k: string, v: string) { data.set(k, [v, ...list(k)]); return list(k).length },
    async ltrim(k: string, a: number, b: number) { data.set(k, list(k).slice(a, b + 1)); return 'OK' },
    async lrange(k: string, a: number, b: number) { return list(k).slice(a, b + 1) },
    async incr() { return 1 }, async expire() { return 1 },
  }
}
const SECRET = 'test-secret', BASE = 'https://site.test'

describe('redacting a visitors\' book entry', () => {
  it('takes out emails, phone numbers and links, and tidies what is left', () => {
    expect(redact('Loved the sun study! Reach me at jo.lee+cv@mail.co or +60 12-345 6789')).toBe('Loved the sun study! Reach me at … or …')
    expect(redact('See https://evil.example/x and www.spam.io now')).toBe('See … and … now')
    expect(redact('  Great   site  ')).toBe('Great site')
  })
})

describe('the visitors\' book', () => {
  it('holds an offered note until Stephen approves it, then shows it, redacted', async () => {
    const kv = fakeKv()
    const url = await offerEntry(kv, 'Lovely plan. me@x.com', 1000, SECRET, BASE)
    expect(url).toMatch(/^https:\/\/site\.test\/api\/book\/approve\?id=[\w-]+&sig=[0-9a-f]+$/)
    expect(await bookEntries(kv)).toEqual([])
    const q = new URL(url!).searchParams
    expect(await approveEntry(kv, q.get('id')!, q.get('sig')!, SECRET)).toBe('added')
    expect(await bookEntries(kv)).toEqual([{ t: 1000, text: 'Lovely plan. …' }])
  })

  it('refuses a forged or altered approval', async () => {
    const kv = fakeKv()
    const q = new URL((await offerEntry(kv, 'hi there', 1, SECRET, BASE))!).searchParams
    expect(await approveEntry(kv, q.get('id')!, 'deadbeef', SECRET)).toBe('refused')
    expect(await approveEntry(kv, 'someone-else', q.get('sig')!, SECRET)).toBe('refused')
    expect(await bookEntries(kv)).toEqual([])
  })

  it('adds an entry once, however often Approve is tapped', async () => {
    const kv = fakeKv()
    const q = new URL((await offerEntry(kv, 'hi there', 1, SECRET, BASE))!).searchParams
    await approveEntry(kv, q.get('id')!, q.get('sig')!, SECRET)
    expect(await approveEntry(kv, q.get('id')!, q.get('sig')!, SECRET)).toBe('already')
    expect(await bookEntries(kv)).toHaveLength(1)
  })

  it('says so when the offer has lapsed', async () => {
    const kv = fakeKv()
    const q = new URL((await offerEntry(kv, 'hi there', 1, SECRET, BASE))!).searchParams
    await kv.set(`book:pending:${q.get('id')}`, null)
    expect(await approveEntry(kv, q.get('id')!, q.get('sig')!, SECRET)).toBe('gone')
  })

  it('does not take a note that is nothing once redacted', async () => {
    expect(await offerEntry(fakeKv(), 'me@x.com', 1, SECRET, BASE)).toBeNull()
  })
})
