import type { Theme } from '@/ui/theme'

/** the tab icon's colours in each theme: the dark one is the light one inverted, in the site's own dark palette */
const C: Record<Theme, { tile: string; arch: string; ink: string }> = {
  light: { tile: '#FAFAF7', arch: '#EDF0F8', ink: '#1F3FBF' },
  dark: { tile: '#0C0E13', arch: '#151925', ink: '#8EA6FF' },
}
const art = (t: Theme) => {
  const c = C[t]
  return `<rect width="32" height="32" rx="7" fill="${c.tile}"/><path d="M4.8 28.4V13.6a11.2 11.2 0 0 1 22.4 0v14.8Z" fill="${c.arch}" stroke="${c.ink}" stroke-width="1.6" stroke-linejoin="round"/><path d="M10.6 13.4h10.8M9.4 18.4h13.2M9.4 23.4h9" stroke="${c.ink}" stroke-width="1.6" stroke-linecap="round"/>`
}
const wrap = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${body}</svg>`
export const iconSvg = (t: Theme) => wrap(art(t))

const ARCH = 'M4.8 28.4V13.6a11.2 11.2 0 0 1 22.4 0v14.8Z', LINES = 'M10.6 13.4h10.8M9.4 18.4h13.2M9.4 23.4h9'
/** the icon drawn straight onto a canvas, as a PNG: every browser takes a PNG tab icon, and redraws it when it changes */
function png(from: Theme, to: Theme | null, r: number): string | null {
  if (typeof Path2D === 'undefined') return null
  const cv = document.createElement('canvas'), S = 64
  cv.width = cv.height = S
  const g = cv.getContext('2d')
  if (!g) return null
  g.scale(S / 32, S / 32)
  const draw = (t: Theme) => {
    const c = C[t]
    g.fillStyle = c.tile; g.beginPath(); g.roundRect(0, 0, 32, 32, 7); g.fill()
    g.lineWidth = 1.6; g.lineJoin = 'round'; g.lineCap = 'round'
    const a = new Path2D(ARCH); g.fillStyle = c.arch; g.fill(a); g.strokeStyle = c.ink; g.stroke(a)
    g.stroke(new Path2D(LINES))
  }
  draw(from)
  if (to && r > 0) { g.save(); g.beginPath(); g.arc(30, 2, r, 0, Math.PI * 2); g.clip(); draw(to); g.restore() }
  try { return cv.toDataURL('image/png') } catch { return null }
}

/** the icon for each theme as a real file (public/): Safari only takes a tab icon from a file, and only as the page loads */
export const iconHref = (t: Theme) => `/icon-${t}.png`
/**
 * Safari reads the tab icon once, as the page loads, and ignores every change after (it shows a blank for a drawn one):
 * there the page's first icon (set by the theme boot script) is the one it keeps, and nothing is drawn.
 */
const safari = () => typeof navigator !== 'undefined' && /^((?!chrome|chromium|crios|edg|fxios|android).)*safari/i.test(navigator.userAgent)

const LIVE_ID = 'theme-icon-live'
const set = (svg: string | null, raster: string | null = null, file: string | null = null) => {
  const href = file ?? raster ?? 'data:image/svg+xml,' + encodeURIComponent(svg ?? ''), type = file || raster ? 'image/png' : 'image/svg+xml'
  // the page's own icon links (the layout's, in the head from the start) are only ever pointed somewhere new, never removed
  document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]').forEach((l) => { if (l.id !== LIVE_ID) { l.href = href; l.type = type } })
  document.getElementById(LIVE_ID)?.remove()
  // and a fresh link, last in the head, every time (the final icon too): Chrome looks again at the tab icon only when one
  // is added, and otherwise keeps showing the last drawn frame of the ink
  const l = document.createElement('link')
  l.id = LIVE_ID; l.rel = 'icon'; l.type = type; l.setAttribute('sizes', 'any'); l.href = href
  document.head.appendChild(l)
}
let timer: ReturnType<typeof setTimeout> | undefined
/** the icon for `t`, at once */
export function syncIcon(t: Theme) { clearTimeout(timer); set(null, null, iconHref(t)) }

/** the ink floods the tab icon too: a circle of the new theme grows from its top right corner (where the switch sits) over `ms` */
export function inkIcon(next: Theme, ms: number) {
  clearTimeout(timer)
  if (safari()) { syncIcon(next); return }
  const from: Theme = next === 'dark' ? 'light' : 'dark', FRAMES = 10, t0 = Date.now()
  const frame = () => {
    const k = Math.min(1, (Date.now() - t0) / ms)
    if (k >= 1) { syncIcon(next); return }
    const r = 46 * Math.pow(k, 1.8) // slow, then faster, like the page's ink
    set(wrap(`${art(from)}<clipPath id="i"><circle cx="30" cy="2" r="${r.toFixed(1)}"/></clipPath><g clip-path="url(#i)">${art(next)}</g>`), png(from, next, r))
    timer = setTimeout(frame, ms / FRAMES)
  }
  frame()
}
