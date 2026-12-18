import { act, render } from '@testing-library/react'
import { LOGOS, type LogoId } from '.'
import { Logo } from '@/ui/Logo'
import { darkStroke } from './darken'
import { allStories, education, recognition } from '@/content'

describe('logo library', () => {
  it('has every logo the content refers to', () => {
    const used = new Set<string>()
    allStories.forEach((s) => s.logo?.forEach((l) => used.add(l)))
    education.forEach((s) => s.logo?.forEach((l) => used.add(l)))
    recognition.forEach((a) => a.logos.forEach((l) => used.add(l)))
    expect(used.size).toBeGreaterThan(10)
    for (const id of used) expect(LOGOS, id).toHaveProperty(id)
  })

  it('every logo has paths (or is one of our seals), a viewBox and at least one colour', () => {
    for (const [id, l] of Object.entries(LOGOS)) {
      expect(l.paths.length || (l.seal?.glyph ? 1 : 0), id).toBeGreaterThan(0)
      expect(l.viewBox, id).toMatch(/^0 0 \d+ \d+$/)
      expect(l.colors.length, id).toBeGreaterThan(0)
    }
  })
})

describe('<Logo>', () => {
  it('draws outlines only, labelled with the organisation', () => {
    const { getByRole, container } = render(<Logo id="ambank" />)
    expect(getByRole('img', { name: 'AmBank' })).toBeInTheDocument()
    expect(container.querySelector('g')).toHaveAttribute('fill', 'none')
  })

  it('gives multi-colour logos a gradient with a unique id per instance', () => {
    const { container } = render(<><Logo id={'figma' as LogoId} /><Logo id={'figma' as LogoId} /></>)
    const ids = [...container.querySelectorAll('linearGradient')].map((g) => g.id)
    expect(ids).toHaveLength(2)
    expect(new Set(ids).size).toBe(2)
  })
})

describe('logos in dark mode', () => {
  const dark = Object.entries(LOGOS).find(([, l]) => !l.seal && l.colors.length === 1 && l.colors[0] === '#111111')!
  it('carry a lightened colour for dark mode beside the brand one, and stroke with whichever the theme picks', () => {
    const { container } = render(<Logo id={dark[0] as LogoId} />)
    const svg = container.querySelector('svg')!
    expect(svg.style.getPropertyValue('--l0')).toBe('#111111')
    expect(svg.style.getPropertyValue('--d0')).toBe(darkStroke('#111111'))
    expect(container.querySelector('g')!.style.stroke).toBe('var(--k0)')
  })
  it('gradient stops take theirs too', () => {
    const { container } = render(<Logo id={'figma' as LogoId} />)
    const stops = [...container.querySelectorAll('stop')]
    expect(stops.map((s) => s.style.stopColor)).toEqual(stops.map((_, i) => `var(--k${i})`))
  })
  it('our seals too', () => {
    const seal = Object.entries(LOGOS).find(([, l]) => l.seal)!
    const { container } = render(<Logo id={seal[0] as LogoId} />)
    expect(container.querySelector('svg')!.style.getPropertyValue('--d0')).toBe(darkStroke(seal[1].colors[0]))
    expect(container.querySelector('text')!.style.fill).toBe('var(--k0)')
  })
})

describe('<Logo draw="scroll">', () => {
  it('starts drawing when it becomes visible, even if visible on load', () => {
    let fire: (v: boolean) => void = () => {}
    class IO { constructor(cb: (e: { isIntersecting: boolean }[]) => void) { fire = (v) => cb([{ isIntersecting: v }]) } observe() {} disconnect() {} }
    vi.stubGlobal('IntersectionObserver', IO)
    const { container } = render(<Logo id="lancaster" draw="scroll" />)
    const root = container.firstElementChild as HTMLElement
    expect(root).not.toHaveAttribute('data-drawn')
    act(() => fire(true))
    expect(root).toHaveAttribute('data-drawn')
    expect(container.querySelector('path')!.style.getPropertyValue('--i')).toBe('0')
    vi.unstubAllGlobals()
  })
})

describe('our seals', () => {
  it('draw their ring text and glyph, labelled with the work rather than a ministry', () => {
    const { container, getByRole } = render(<Logo id="seal-health" />)
    expect(container.querySelector('textPath')?.textContent).toContain('EMERGENCY')
    expect(getByRole('img', { name: 'Emergency care' })).toBeInTheDocument()
  })
})
