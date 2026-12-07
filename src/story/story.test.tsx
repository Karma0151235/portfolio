import { render, screen } from '@testing-library/react'
import { StoryPage } from './StoryPage'
import { experience } from '@/content'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/experience/ambank' }))

describe('StoryPage', () => {
  const ambank = experience.find((s) => s.slug === 'ambank')!

  it('numbers the three steps without naming the structure', () => {
    render(<StoryPage story={ambank} total={3} prev={experience[0]} next={experience[2]} />)
    for (const n of ['1', '2', '3']) expect(screen.getByText(n, { selector: '[data-step-badge]' })).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/situation|complication|resolution/i)
  })

  it('shows the outcomes and links back to the room and to neighbours', () => {
    render(<StoryPage story={ambank} total={3} prev={experience[0]} next={experience[2]} />)
    expect(screen.getByText('teams on one governance spine')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /all experience/i })).toHaveAttribute('href', '/experience')
    expect(screen.getByRole('link', { name: /AI Forward Deployed Engineer/ })).toHaveAttribute('href', '/experience/axium')
  })
})
