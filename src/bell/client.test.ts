import { ringBell, sendNote } from './client'

describe('ringing from the page', () => {
  let fetchMock: ReturnType<typeof vi.fn>
  const answer = (body: object) => fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status: 200 }))
  beforeEach(() => { fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock); sessionStorage.clear(); vi.useFakeTimers(); vi.setSystemTime(1_000_000) })
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

  it('reports what the server did', async () => {
    answer({ sent: true }); expect(await ringBell()).toBe('sent')
    vi.setSystemTime(1_000_000 + 130_000)
    answer({ sent: false, reason: 'limited' }); expect(await ringBell()).toBe('limited')
    vi.setSystemTime(1_000_000 + 260_000)
    fetchMock.mockRejectedValueOnce(new Error('offline')); expect(await ringBell()).toBe('unavailable')
  })

  it('does not ask the server again within two minutes of a ring that buzzed', async () => {
    answer({ sent: true }); await ringBell()
    vi.setSystemTime(1_000_000 + 30_000)
    expect(await ringBell()).toBe('limited')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('sends a note', async () => {
    answer({ sent: true })
    expect(await sendNote('hello', true)).toBe('sent')
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ kind: 'note', note: 'hello', book: true })
  })
})
