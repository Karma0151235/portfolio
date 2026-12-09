import { POST } from '@/app/api/bell/route'

const post = (body: unknown) => POST(new Request('http://x/api/bell', { method: 'POST', body: JSON.stringify(body), headers: { 'x-forwarded-for': '203.0.113.9' } }))

describe('/api/bell without a topic or a store', () => {
  beforeEach(() => { vi.stubEnv('NTFY_TOPIC', ''); vi.stubEnv('KV_REST_API_URL', ''); vi.stubEnv('UPSTASH_REDIS_REST_URL', '') })
  afterEach(() => vi.unstubAllEnvs())

  it('still answers a ring, saying it could not send', async () => {
    const r = await post({ kind: 'ring', page: 'home page' })
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ sent: false, reason: 'unavailable' })
  })

  it('refuses nonsense', async () => {
    expect((await post({ kind: 'toll' })).status).toBe(400)
  })
})
