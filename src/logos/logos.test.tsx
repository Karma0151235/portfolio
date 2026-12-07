import { act, render } from '@testing-library/react'
import { LOGOS, type LogoId } from '.'
import { Logo } from '@/ui/Logo'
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
