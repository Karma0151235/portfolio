import { render, screen } from '@testing-library/react'
import { VisitorCount, VisitorOutcomes, resetVisits } from './counts'

const serve = (body: unknown, ok = true) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status: ok ? 200 : 500 })))
beforeEach(() => resetVisits())
afterEach(() => vi.unstubAllGlobals())

describe('the visitor count on the home page', () => {
  it('says how many have come, and how many today', async () => {
    serve({ visits: [], total: 412, today: 3 })
    render(<VisitorCount />)
    expect(await screen.findByText('412 VISITORS · 3 TODAY')).toBeInTheDocument()
  })

  it('says one visitor, not one visitors; leaves out today when there were none', async () => {
    serve({ visits: [], total: 1, today: 0 })
    render(<VisitorCount />)
    expect(await screen.findByText('1 VISITOR')).toBeInTheDocument()
  })

  it('shows nothing before anyone has come, or when the count cannot be had', async () => {
    serve({ visits: [], total: 0, today: 0 })
    const a = render(<VisitorCount />)
    await new Promise((r) => setTimeout(r, 10))
    expect(a.container.textContent).toBe('')
    a.unmount(); resetVisits(); serve({}, false)
    const b = render(<VisitorCount />)
    await new Promise((r) => setTimeout(r, 10))
    expect(b.container.textContent).toBe('')
  })
})

describe('the visitors among the numbers on the Tracing Floor', () => {
  it('adds the visitor count after the others', async () => {
    serve({ visits: [], total: 57, today: 2 })
    render(<VisitorOutcomes items={[{ value: 0, caption: 'audio files' }]} />)
    expect(await screen.findByText('57')).toBeInTheDocument()
    expect(screen.getByText('visitors so far; their figures still walk the plan')).toBeInTheDocument()
  })

  it('shows a dash until the count arrives', () => {
    serve({ visits: [], total: 57, today: 2 })
    render(<VisitorOutcomes items={[]} />)
    expect(screen.getByText('—')).toBeInTheDocument()
  })
})
