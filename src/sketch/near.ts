/**
 * Runs `go` once, when `el` comes within a screen of view (at once where IntersectionObserver is missing).
 * Drawings further down a story are built as the visitor nears them, not all in the page's first moments.
 * Returns a cancel.
 */
export function whenNear(el: Element, go: () => void): () => void {
  if (typeof IntersectionObserver === 'undefined') { go(); return () => {} }
  let done = false
  const io = new IntersectionObserver((entries) => {
    if (done || !entries.some((e) => e.isIntersecting)) return
    done = true; io.disconnect(); go()
  }, { rootMargin: '100% 0px' })
  io.observe(el)
  return () => { done = true; io.disconnect() }
}
