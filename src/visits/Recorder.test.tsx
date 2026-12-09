import { render } from '@testing-library/react'
import { Recorder } from './Recorder'

let path = '/'
vi.mock('next/navigation', () => ({ usePathname: () => path }))

const bodies = (f: ReturnType<typeof vi.fn>) => f.mock.calls.map((c) => JSON.parse((c[1] as RequestInit).body as string))

describe('the visit recorder', () => {
  let fetchMock: ReturnType<typeof vi.fn>
  beforeEach(() => {
    fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })))
    vi.stubGlobal('fetch', fetchMock)
    sessionStorage.clear(); localStorage.clear(); path = '/'
    window.history.replaceState(null, '', '/')
  })
  afterEach(() => vi.unstubAllGlobals())

  it('starts a visit, then adds each room as it is opened', () => {
    const { rerender } = render(<Recorder />)
    path = '/projects/finintel'; rerender(<Recorder />)
    path = '/'; rerender(<Recorder />)
    path = '/contact'; rerender(<Recorder />)
    const b = bodies(fetchMock)
    expect(b.map((x) => x.room ?? null)).toEqual([null, 'projects', 'contact'])
    expect(new Set(b.map((x) => x.id)).size).toBe(1)
    expect(b[0].id).toMatch(/^[A-Za-z0-9_-]{16,40}$/)
  })

  it('keeps one visit across reloads in the same tab', () => {
    render(<Recorder />).unmount()
    render(<Recorder />)
    expect(bodies(fetchMock).filter((x) => !x.room)).toHaveLength(1)
  })

  it('never records the owner: /?me marks this browser, /?me=0 unmarks it', () => {
    window.history.replaceState(null, '', '/?me')
    render(<Recorder />)
    expect(localStorage.getItem('pf.me')).toBe('1')
    expect(fetchMock).not.toHaveBeenCalled()
    window.history.replaceState(null, '', '/?me=0')
    render(<Recorder />)
    expect(localStorage.getItem('pf.me')).toBeNull()
  })

  it('never records an automated browser', () => {
    Object.defineProperty(navigator, 'webdriver', { value: true, configurable: true })
    render(<Recorder />)
    expect(fetchMock).not.toHaveBeenCalled()
    Object.defineProperty(navigator, 'webdriver', { value: false, configurable: true })
  })
})
