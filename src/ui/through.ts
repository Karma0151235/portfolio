/**
 * While a page transition plays (the dark-mode ink, a page opening or closing), the browser shows the page through its
 * view-transition layer, and every press lands on the page root instead of what is under the pointer: buttons stop
 * answering. This hands each press, drag and click on to the thing under the pointer, found by its box, so the page
 * keeps working all the way through.
 */
const PLAYING = /\b(inking|pop|pop-back)\b/
const TARGETS = 'a[href], button, [role="button"], [role="switch"], [role="slider"], input, select, textarea, label, summary, [tabindex]:not([tabindex="-1"]), canvas'
const TYPES = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu'] as const

/** the smallest pressable thing whose box holds the point: a button over a 3D drawing wins over the drawing */
export function pick(x: number, y: number): HTMLElement | null {
  let best: HTMLElement | null = null, area = Infinity
  for (const el of document.querySelectorAll<HTMLElement>(TARGETS)) {
    const r = el.getBoundingClientRect()
    if (x < r.left || x > r.right || y < r.top || y > r.bottom || !r.width || !r.height) continue
    if (el.closest('[inert], [aria-hidden="true"] button')) continue
    const a = r.width * r.height
    if (a < area) { area = a; best = el }
  }
  return best
}

/** start handing presses through; returns the way to stop */
export function passThrough(): () => void {
  const html = document.documentElement
  const passed = new WeakSet<Event>()
  // a drag stays with what it started on
  let held: HTMLElement | null = null
  const on = (e: Event) => {
    if (passed.has(e) || e.target !== html || !PLAYING.test(html.className)) return
    const m = e as MouseEvent
    const to = (e.type === 'pointermove' || e.type === 'pointerup') && held ? held : pick(m.clientX, m.clientY)
    if (e.type === 'pointerdown') held = to
    if (e.type === 'pointerup' || e.type === 'pointercancel') held = null
    if (!to) return
    e.stopPropagation()
    const init: PointerEventInit = { bubbles: true, cancelable: true, composed: true, clientX: m.clientX, clientY: m.clientY, screenX: m.screenX, screenY: m.screenY, button: m.button, buttons: m.buttons, ctrlKey: m.ctrlKey, shiftKey: m.shiftKey, altKey: m.altKey, metaKey: m.metaKey }
    const pe = typeof PointerEvent !== 'undefined' && e instanceof PointerEvent ? e : null
    const copy = pe ? new PointerEvent(e.type, { ...init, pointerId: pe.pointerId, pointerType: pe.pointerType, isPrimary: pe.isPrimary }) : new MouseEvent(e.type, init)
    passed.add(copy)
    if (!to.dispatchEvent(copy)) e.preventDefault()
    if (e.type === 'pointerdown' && to.matches('input, select, textarea, [tabindex]')) to.focus()
  }
  for (const t of TYPES) window.addEventListener(t, on, true)
  return () => { for (const t of TYPES) window.removeEventListener(t, on, true) }
}
