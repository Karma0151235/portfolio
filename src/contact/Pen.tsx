'use client'
import { useEffect, useRef, type RefObject } from 'react'
import { sound } from '@/ui/sound'
import { pluck, ring, type Pluck } from './string'
import styles from './letter.module.css'

/** where a place in the text falls, by the ink that is drawn under the field */
function placeOf(ink: HTMLElement, at: number): { x: number; y: number; h: number } | null {
  const walk = document.createTreeWalker(ink, NodeFilter.SHOW_TEXT), box = ink.getBoundingClientRect(), r = document.createRange()
  let left = at
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const len = n.nodeValue!.length
    if (left < len) {
      r.setStart(n, left); r.setEnd(n, left + 1)
      const c = r.getClientRects?.() ?? [], b = c[c.length - 1]
      if (b) return { x: Math.min(b.left - box.left, box.width), y: b.top - box.top, h: b.height }
    }
    left -= len
  }
  return null
}

/**
 * The pen: a caret that glides to where the next letter goes, and the line under it, which is a string. Every key plucks
 * it at the pen, it shivers and comes to rest, and a letter taken back lifts off the page. It draws only while something
 * moves, and it is all decoration: the field underneath is an ordinary one, and keeps its own caret without this.
 */
export function Pen({ area, ink, text }: { area: RefObject<HTMLTextAreaElement | null>; ink: RefObject<HTMLDivElement | null>; text: string }) {
  const layer = useRef<HTMLDivElement>(null), caret = useRef<HTMLSpanElement>(null), line = useRef<SVGPathElement>(null)
  const was = useRef(text), go = useRef<((typed: string, gone: string) => void) | null>(null)

  useEffect(() => {
    const a = area.current, i = ink.current, l = layer.current, c = caret.current, p = line.current
    if (!a || !i || !l || !c || !p) return
    let raf = 0, last = 0, still = 0, plucks: Pluck[] = [], held = 0
    const at = { x: 0, y: 0, h: 22 }, to = { x: 0, y: 0, h: 22 }
    let placed = false
    const aim = () => {
      const on = document.activeElement === a && a.selectionStart === a.selectionEnd && !a.readOnly
      const b = placeOf(i, a.selectionEnd)
      if (b) { if (!placed || Math.abs(b.y - to.y) > 2) { at.x = b.x; at.y = b.y; at.h = b.h; placed = true } Object.assign(to, b) } // a new line is a new place, not a glide back across the page
      l.toggleAttribute('data-on', on && !!b); a.toggleAttribute('data-pen', on && !!b)
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(draw) }
    }
    const draw = (t: number) => {
      const dt = Math.min(40, Math.max(0, t - last)); last = t
      const k = 1 - Math.exp(-dt / 34), dx = to.x - at.x
      at.x = Math.abs(dx) < 0.05 ? to.x : at.x + dx * k
      // the faster it moves the wider and shorter it is drawn, as a wet stroke is
      const far = Math.min(1, Math.abs(to.x - at.x) / 26)
      c.style.transform = `translate(${at.x}px, ${at.y}px) scale(${1 + far * 3}, ${1 - far * 0.16})`
      c.style.height = `${at.h}px`
      plucks = plucks.filter((q) => t - q.t < 1200)
      const w = i.clientWidth, y = at.y + at.h + 2.5
      p.setAttribute('d', ring(plucks, t, w, y)); held += ((plucks.length ? 1 : 0) - held) * k * 0.5
      p.style.opacity = String(0.22 + held * 0.5)
      const moving = at.x !== to.x || plucks.length > 0 || held > 0.02
      still = moving ? 0 : still + 1
      raf = still < 2 ? requestAnimationFrame(draw) : 0
    }
    go.current = (typed, gone) => {
      const from = { ...to }
      aim()
      c.getAnimations().forEach((n) => { n.currentTime = 0 }) // solid while writing, blinking only at rest
      const now = performance.now()
      if (typed) sound.key(/\s$/.test(typed) ? 0 : typed.charCodeAt(typed.length - 1), /\s$/.test(typed)); else if (gone) sound.key(1, true)
      if (typed || gone) { plucks = pluck(plucks, { t: now, x: to.x, a: !typed ? -2.6 : /[.!?\n]$/.test(typed) ? 8 : /\s$/.test(typed) ? 3 : 5.5 }); if (!raf) { last = now; raf = requestAnimationFrame(draw) } }
      if (gone && !typed && gone.length <= 24 && !gone.includes('\n') && gone.trim() && Math.abs(from.y - to.y) < 2) {
        const g = document.createElement('span')
        g.className = styles.lift; g.textContent = gone; g.style.left = `${to.x}px`; g.style.top = `${to.y}px`; g.style.lineHeight = `${to.h}px`
        l.append(g)
        g.animate([{ opacity: 0.75, transform: 'none', filter: 'blur(0)' }, { opacity: 0, transform: 'translateY(-13px) rotate(-5deg)', filter: 'blur(2.5px)' }], { duration: 340, easing: 'cubic-bezier(.2, .7, .3, 1)' }).onfinish = () => g.remove()
      }
    }
    const size = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(aim)
    size?.observe(i)
    document.addEventListener('selectionchange', aim); a.addEventListener('focus', aim); a.addEventListener('blur', aim)
    aim()
    return () => { cancelAnimationFrame(raf); size?.disconnect(); document.removeEventListener('selectionchange', aim); a.removeEventListener('focus', aim); a.removeEventListener('blur', aim); a.removeAttribute('data-pen'); go.current = null }
  }, [area, ink])

  useEffect(() => {
    const p = was.current; was.current = text
    if (p === text) return
    let a = 0, b = 0
    while (a < p.length && a < text.length && p[a] === text[a]) a++
    while (b < p.length - a && b < text.length - a && p[p.length - 1 - b] === text[text.length - 1 - b]) b++
    go.current?.(text.slice(a, text.length - b), p.slice(a, p.length - b))
  }, [text])

  return (
    <div ref={layer} className={styles.pen} aria-hidden="true">
      <svg><path ref={line} /></svg>
      <span ref={caret} className={styles.caret} />
    </div>
  )
}
