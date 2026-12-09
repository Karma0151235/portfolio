import { GET } from '@/app/api/book/route'
import { POST as APPROVE } from '@/app/api/book/approve/route'

describe('/api/book without a database', () => {
  beforeEach(() => { vi.stubEnv('KV_REST_API_URL', ''); vi.stubEnv('UPSTASH_REDIS_REST_URL', ''); vi.stubEnv('BOOK_SECRET', 's') })
  afterEach(() => vi.unstubAllEnvs())

  it('lists no entries', async () => {
    const r = await GET()
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual([])
  })

  it('refuses an approval it cannot check', async () => {
    const r = await APPROVE(new Request('http://x/api/book/approve?id=abcdef&sig=00', { method: 'POST' }))
    expect(r.status).toBe(403)
  })
})
