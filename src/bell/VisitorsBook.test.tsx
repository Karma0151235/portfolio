import { render, screen } from '@testing-library/react'
import { VisitorsBook } from './VisitorsBook'

const serve = (body: unknown) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body))))
afterEach(() => vi.unstubAllGlobals())

describe("the visitors' book", () => {
  it('shows approved entries, newest first, with their dates', async () => {
    serve([{ t: Date.parse('2026-12-09T04:00:00Z'), text: 'Loved the sun study.' }, { t: Date.parse('2026-11-30T04:00:00Z'), text: 'Rang twice.' }])
    render(<VisitorsBook />)
    const items = await screen.findAllByRole('listitem')
    expect(items.map((i) => i.textContent)).toEqual(['9 Dec 2026Loved the sun study.', '30 Nov 2026Rang twice.'])
  })

  it('invites the first entry when the book is empty', async () => {
    serve([])
    render(<VisitorsBook />)
    expect(await screen.findByText(/ring the bell at the west door/i)).toBeInTheDocument()
  })
})
