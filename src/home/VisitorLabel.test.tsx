import { render, screen } from '@testing-library/react'
import { VisitorLabel } from './VisitorLabel'

describe('the visitor label', () => {
  it('says who this was only as far as when they came and where they went', () => {
    const now = Date.now()
    render(<VisitorLabel now={now} visit={{ t: now - 60_000, rooms: ['projects', 'repository', 'contact'] }} />)
    expect(screen.getByText('Visitor')).toBeInTheDocument()
    expect(screen.getByText(/^today · /)).toBeInTheDocument()
    expect(screen.getByText('Projects → Contact')).toBeInTheDocument()
    expect(screen.queryByText(/Repository/)).toBeNull()
  })
  it('renders nothing without a visit', () => {
    const { container } = render(<VisitorLabel now={0} visit={null} />)
    expect(container.textContent).toBe('')
  })
})
