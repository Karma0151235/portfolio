import { render, screen, within } from '@testing-library/react'
import { BayPlan, bayItems } from './BayPlan'
import { experience, work } from '@/content'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))

describe('BayPlan', () => {
  it('draws one linked bay per story, with its title, number and sheet', () => {
    render(<BayPlan items={bayItems(experience, 'A')} columns={3} />)
    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(3)
    const amb = screen.getByRole('link', { name: /Strategic Transformation/ })
    expect(amb).toHaveAttribute('href', '/experience/ambank')
    expect(within(amb).getByText('~60%')).toBeInTheDocument()
    expect(within(amb).getByText('A-02')).toBeInTheDocument()
    expect(within(amb).getByRole('img', { name: 'AmBank' })).toBeInTheDocument()
  })

  it('labels each bay with its sector and what changed', () => {
    render(<BayPlan items={bayItems(work, 'B')} columns={3} />)
    expect(screen.getAllByRole('link')).toHaveLength(6)
    expect(screen.getByRole('link', { name: /FinIntel/ }).textContent).toMatch(/FINANCE.*AWARD-WINNING/)
  })
})

describe('Turntable', () => {
  it('falls back to the bay plan when WebGL is missing', async () => {
    const { Turntable } = await import('./Turntable')
    render(<Turntable name="Projects" items={[]} filters={[]} fallback={<BayPlan items={bayItems(work, 'B')} columns={3} />} />)
    expect(screen.getAllByRole('link')).toHaveLength(6)
  })
})
