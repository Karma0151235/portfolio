import { afterEach, describe, expect, it, vi } from 'vitest'
import { whenNear } from './near'

type Entry = { isIntersecting: boolean }
let made: { cb: (e: Entry[]) => void; opts?: IntersectionObserverInit; observed: Element[]; off: boolean }[] = []
class FakeIO {
  rec: (typeof made)[number]
  constructor(cb: (e: Entry[]) => void, opts?: IntersectionObserverInit) { this.rec = { cb, opts, observed: [], off: false }; made.push(this.rec) }
  observe(el: Element) { this.rec.observed.push(el) }
  disconnect() { this.rec.off = true }
}
afterEach(() => { made = []; vi.unstubAllGlobals() })

describe('whenNear: a drawing is built only once it comes within a screen of view', () => {
  it('waits until the element nears the screen, then runs once and stops watching', () => {
    vi.stubGlobal('IntersectionObserver', FakeIO)
    const el = document.createElement('div'), go = vi.fn()
    whenNear(el, go)
    expect(made[0].observed).toEqual([el])
    expect(made[0].opts?.rootMargin).toBe('100% 0px')
    made[0].cb([{ isIntersecting: false }])
    expect(go).not.toHaveBeenCalled()
    made[0].cb([{ isIntersecting: true }])
    made[0].cb([{ isIntersecting: true }])
    expect(go).toHaveBeenCalledTimes(1)
    expect(made[0].off).toBe(true)
  })
  it('cancelling before it nears means it never runs', () => {
    vi.stubGlobal('IntersectionObserver', FakeIO)
    const go = vi.fn(), cancel = whenNear(document.createElement('div'), go)
    cancel()
    expect(made[0].off).toBe(true)
    made[0].cb([{ isIntersecting: true }])
    expect(go).not.toHaveBeenCalled()
  })
  it('without IntersectionObserver it runs at once', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const go = vi.fn()
    whenNear(document.createElement('div'), go)
    expect(go).toHaveBeenCalledTimes(1)
  })
})
