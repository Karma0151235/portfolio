import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { AwardPlan } from './AwardPlan'
import { readFileSync } from 'node:fs'
import { recognition } from '@/content'
import { Logo } from '@/ui/Logo'

// the page renders logos on the server and hands them over; the client component never imports path data
const marks = (big: boolean) => Object.fromEntries(recognition.map((a) => [a.slug, a.logos.map((l) => <Logo key={l} id={l} draw={big ? 'scroll' : 'none'} />)]))
const props = { awards: recognition, bayMarks: marks(false), panelMarks: marks(true) }

describe('AwardPlan bundle', () => {
  it('imports no logo data into client code', () => {
    const src = readFileSync('src/treasury/AwardPlan.tsx', 'utf8')
    expect(src).not.toMatch(/@\/logos|@\/ui\/Logo/)
  })
})

describe('AwardPlan', () => {
  it('draws one bay per award, each with its logos', () => {
    render(<AwardPlan {...props} />)
    const bays = screen.getAllByRole('button', { name: /details/i })
    expect(bays).toHaveLength(6)
    const hack = screen.getByRole('button', { name: /HackLab/ })
    for (const n of ['AmBank', 'Huawei', 'Microsoft']) expect(within(hack).getByRole('img', { name: n })).toBeInTheDocument()
  })

  it('expands a bay into its detail, linking the related story, and closes on Escape', () => {
    render(<AwardPlan {...props} />)
    act(() => { fireEvent.click(screen.getByRole('button', { name: /HackLab/ })) })
    const panel = screen.getByRole('dialog', { name: /HackLab/ })
    expect(within(panel).getByRole('link', { name: /FinIntel|story/i })).toHaveAttribute('href', '/projects/finintel')
    expect(within(panel).getByRole('button', { name: /close/i })).toHaveFocus()
    act(() => { fireEvent.keyDown(panel, { key: 'Escape' }) })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: /HackLab/ })).toHaveFocus()
  })
})

describe('AwardPlan photos', () => {
  it('shows the photo from the day in its panel, with the logos kept small beside the text', () => {
    render(<AwardPlan {...props} photos={{ hacklab: <span role="img" aria-label="On stage at HackLab" /> }} />)
    act(() => { fireEvent.click(screen.getByRole('button', { name: /HackLab/ })) })
    const panel = screen.getByRole('dialog', { name: /HackLab/ })
    expect(within(panel).getByRole('img', { name: 'On stage at HackLab' })).toBeInTheDocument()
    for (const n of ['AmBank', 'Huawei', 'Microsoft']) expect(within(panel).getByRole('img', { name: n })).toBeInTheDocument()
  })

  it('keeps the large logos for awards without a photo', () => {
    render(<AwardPlan {...props} photos={{}} />)
    act(() => { fireEvent.click(screen.getByRole('button', { name: /Sea/ })) })
    expect(within(screen.getByRole('dialog')).queryByRole('figure')).toBeNull()
  })
})

describe('AwardPlan escape', () => {
  it('closes on Escape even before focus has moved into the panel', () => {
    render(<AwardPlan {...props} />)
    act(() => { fireEvent.click(screen.getByRole('button', { name: /HackLab/ })) })
    ;(document.activeElement as HTMLElement | null)?.blur()
    act(() => { fireEvent.keyDown(document.body, { key: 'Escape' }) })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('AwardPlan modality', () => {
  it('makes the plan behind an open award inert and marks the panel modal', () => {
    const { container } = render(<AwardPlan {...props} />)
    const bay = screen.getByRole('button', { name: /HackLab/ })
    expect(bay).toHaveAttribute('aria-haspopup', 'dialog')
    withWidth(true) // phones: the award is a fixed sheet and the page behind it holds still
    act(() => { fireEvent.click(bay) })
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true')
    expect(container.querySelector('ol')).toHaveAttribute('inert')
    expect(document.body.style.overflow).toBe('hidden')
    act(() => { fireEvent.keyDown(document.body, { key: 'Escape' }) })
    expect(container.querySelector('ol')).not.toHaveAttribute('inert')
    expect(document.body.style.overflow).toBe('')
  })

  const withWidth = (phone: boolean) => {
    window.matchMedia = ((q: string) => ({ matches: phone && q.includes('max-width'), media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
  }
  afterEach(() => { delete (window as { matchMedia?: unknown }).matchMedia })

  it('keeps the page scrollable on wide screens, so Close can always be reached', () => {
    withWidth(false)
    render(<AwardPlan {...props} />)
    act(() => { fireEvent.click(screen.getByRole('button', { name: /HackLab/ })) })
    expect(document.body.style.overflow).toBe('')
  })
})
