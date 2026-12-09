import { GET, POST } from '@/app/api/visits/route'

const post = (body: unknown) => POST(new Request('http://x/api/visits', { method: 'POST', body: JSON.stringify(body), headers: { 'user-agent': 'Mozilla/5.0 Safari' } }))

describe('/api/visits without a database (local, tests, preview without env)', () => {
  beforeEach(() => { vi.stubEnv('UPSTASH_REDIS_REST_URL', ''); vi.stubEnv('KV_REST_API_URL', '') })
  afterEach(() => vi.unstubAllEnvs())

  it('lists no visits and counts none', async () => {
    const res = await GET()
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ visits: [], total: 0, today: 0 })
  })

  it('takes a well-formed post and quietly does nothing', async () => {
    expect((await post({ id: 'abcdefghijklmnop', room: 'projects' })).status).toBe(204)
  })

  it('refuses a malformed one', async () => {
    expect((await post({ id: 'x' })).status).toBe(400)
  })

  it('ignores bots', async () => {
    const res = await POST(new Request('http://x/api/visits', { method: 'POST', body: JSON.stringify({ id: 'abcdefghijklmnop' }), headers: { 'user-agent': 'Googlebot/2.1' } }))
    expect(res.status).toBe(204)
  })
})
