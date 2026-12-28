import { act, render, renderHook, screen } from '@testing-library/react'
import { ROOMS, roomBBox } from './plan'
import { useRoomFlight } from './useRoomFlight'
import { PlanFallback } from './PlanFallback'

const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, prefetch: vi.fn() }) }))

describe('plan', () => {
  it('has exactly the nine rooms, repository hidden', () => {
    expect(ROOMS.map((r) => r.id).sort()).toEqual(['almonry', 'chess', 'contact', 'education', 'experience', 'liftingyard', 'projects', 'repository', 'songschool', 'tracingfloor', 'treasury'])
    expect(ROOMS.find((r) => r.id === 'treasury')!.href).toBe('/treasury')
    expect(ROOMS.find((r) => r.id === 'repository')!.hidden).toBe(true)
  })
  it('counts the apse in the education bounding box', () => {
    const ed = ROOMS.find((r) => r.id === 'education')!
    const [, , w, h] = ed.rect!
    expect(roomBBox(ed)[2]).toBe(w + h / 2)
  })
})

describe('useRoomFlight', () => {
  it('refuses a second flight while one is in progress', () => {
    const { result } = renderHook(() => useRoomFlight())
    let a = false, b = true
    act(() => { a = result.current.start('projects') })
    act(() => { b = result.current.start('experience') })
    expect(a).toBe(true)
    expect(b).toBe(false)
    expect(result.current.state).toBe('flying')
  })
})

describe('PlanFallback', () => {
  it('links every room, including the quiet repository', () => {
    render(<PlanFallback />)
    for (const r of ROOMS) expect(screen.getByRole('link', { name: new RegExp(r.label, 'i') })).toHaveAttribute('href', r.href)
  })
})
