import { act, render } from '@testing-library/react'
import { LOGOS, type LogoId } from '.'
import { Logo } from '@/ui/Logo'
import { darkLogo } from './darken'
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

  it('every logo has paths, a viewBox and at least one colour', () => {
    for (const [id, l] of Object.entries(LOGOS)) {
      expect(l.paths.length, id).toBeGreaterThan(0)
      if (l.tones) { expect(l.tones, id).toHaveLength(l.paths.length); for (const t of l.tones) expect(l.colors[t], id).toBeTruthy() }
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
  const dark = Object.entries(LOGOS).find(([, l]) => l.colors.length === 1 && l.colors[0] === '#111111')!
  it('carry a brightened colour for dark mode beside the brand one, and stroke with whichever the theme picks', () => {
    const { container } = render(<Logo id={dark[0] as LogoId} />)
    const svg = container.querySelector('svg')!
    expect(svg.style.getPropertyValue('--l0')).toBe('#111111')
    expect(svg.style.getPropertyValue('--d0')).toBe(darkLogo('#111111'))
    expect(container.querySelector('g')!.style.stroke).toBe('var(--k0)')
  })
  it('gradient stops take theirs too', () => {
    const { container } = render(<Logo id={'figma' as LogoId} />)
    const stops = [...container.querySelectorAll('stop')]
    expect(stops.map((s) => s.style.stopColor)).toEqual(stops.map((_, i) => `var(--k${i})`))
  })
  it('a logo with a colour per part strokes each part in its own, both themes', () => {
    const { container } = render(<Logo id="madani" />)
    const svg = container.querySelector('svg')!
    expect(svg.style.getPropertyValue('--d2')).toBe(darkLogo(LOGOS.madani.colors[2]))
    expect([...container.querySelectorAll('path')].map((p) => p.style.stroke)).toEqual(LOGOS.madani.tones!.map((t) => `var(--k${t})`))
    expect(container.querySelector('linearGradient')).toBeNull()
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

describe('the public-good work', () => {
  it('carries the Malaysia Madani logo: the hand of five towers, the crescent and the star', () => {
    for (const slug of ['aegis', 'terang', 'maustudy']) expect(allStories.find((st) => st.slug === slug)?.logo, slug).toContain('madani')
    const { getByRole } = render(<Logo id="madani" />)
    expect(getByRole('img', { name: 'Malaysia Madani' })).toBeInTheDocument()
    expect(LOGOS.madani.paths).toHaveLength(5)
  })
})

describe('a solid logo', () => {
  it('draws in its first colour, with no gradient', () => {
    const { container } = render(<Logo id="um" solid />)
    expect(container.querySelector('linearGradient')).toBeNull()
    expect(render(<Logo id="um" />).container.querySelector('linearGradient')).not.toBeNull()
  })
})
