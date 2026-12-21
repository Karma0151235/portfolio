import { render, screen, within } from '@testing-library/react'
import { EducationPage } from './EducationPage'

describe('EducationPage', () => {
  it('is one entry with five numbered sections, in order', () => {
    render(<EducationPage />)
    const sections = screen.getAllByRole('region').filter((s) => s.hasAttribute('data-school'))
    expect(sections.map((s) => s.getAttribute('data-school'))).toEqual(['igcse', 'lancaster', 'stpauls', 'ecole42', 'um'])
    expect(sections.map((s) => within(s).getByText(/^[1-5]$/).textContent)).toEqual(['1', '2', '3', '4', '5'])
  })

  it('draws the Cambridge shield first, then Lancaster and Sunway side by side', () => {
    render(<EducationPage />)
    const [school, first] = screen.getAllByRole('region')
    expect(within(school).getByRole('img', { name: /Cambridge/ })).toBeInTheDocument()
    expect(within(first).getByRole('img', { name: 'Lancaster University' })).toBeInTheDocument()
    expect(within(first).getByRole('img', { name: 'Sunway University' })).toBeInTheDocument()
  })

  it('weaves the formation into St. Paul\'s', () => {
    render(<EducationPage />)
    expect(screen.getByRole('region', { name: /St. Paul/ }).textContent).toContain('Idris Jala')
  })
})

describe('ties and sites', () => {
  it('St Paul\'s shows the church, partner and accreditor it answers to, and its own site', () => {
    render(<EducationPage />)
    const sp = screen.getByRole('region', { name: /St. Paul/ })
    for (const n of ['St. Paul\'s Theological College', 'Anglican Diocese of West Malaysia', 'St Mellitus College', 'Asia Theological Association']) expect(within(sp).getByRole('img', { name: n })).toBeInTheDocument()
    expect(sp.textContent).toContain('accredited by the Asia Theological Association')
    expect(within(sp).getByRole('link', { name: /sptc\.my/ })).toHaveAttribute('href', 'https://www.sptc.my')
  })

  it('42 links its own site; the well-known universities link none', () => {
    render(<EducationPage />)
    expect(within(screen.getByRole('region', { name: /42 Malaysia/ })).getByRole('link', { name: /42malaysia\.edu\.my/ })).toHaveAttribute('href', 'https://42malaysia.edu.my')
    expect(within(screen.getByRole('region', { name: /University of Malaya/ })).queryByRole('link')).toBeNull()
  })
})
