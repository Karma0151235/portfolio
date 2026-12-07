import { render, screen } from '@testing-library/react'
import { RichText } from './RichText'
import { Outcomes } from './Outcomes'
import { sound } from './sound'
import * as rm from './useReducedMotion'

describe('RichText', () => {
  it('renders bold and vermilion marks', () => {
    const { container } = render(<RichText text="Passing meant **90+ artefacts** and ==CFTO sign-off==." />)
    expect(container.innerHTML).toContain('<b>90+ artefacts</b>')
    expect(container.querySelector('.red')?.textContent).toBe('CFTO sign-off')
  })
})

describe('Outcomes', () => {
  it('shows final values immediately under reduced motion', () => {
    vi.spyOn(rm, 'useReducedMotion').mockReturnValue(true)
    render(<Outcomes items={[{ value: 60, prefix: '~', suffix: '%', caption: 'faster' }, { value: 'CFTO', caption: 'sign-off' }]} />)
    expect(screen.getByText('~60%')).toBeInTheDocument()
    expect(screen.getByText('CFTO')).toBeInTheDocument()
  })
})

describe('sound', () => {
  beforeEach(() => localStorage.clear())
  it('is off by default', () => {
    expect(sound.enabled()).toBe(false)
  })
  it('persists the toggle', () => {
    sound.set(true)
    expect(localStorage.getItem('pf.sound')).toBe('1')
    expect(sound.enabled()).toBe(true)
  })
})
