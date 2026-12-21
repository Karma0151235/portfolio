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

const set = (svg: string, raster: string | null = null) => {
  const href = raster ?? 'data:image/svg+xml,' + encodeURIComponent(svg), type = raster ? 'image/png' : 'image/svg+xml'
  document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]').forEach((l) => { l.href = href; l.type = type })
  // and a fresh link of our own, last in the head: some browsers only look again at the tab icon when one is added
  document.getElementById('theme-icon')?.remove()
  const l = document.createElement('link')
  l.id = 'theme-icon'; l.rel = 'icon'; l.type = type; l.setAttribute('sizes', 'any'); l.href = href
  document.head.appendChild(l)
}
let timer: ReturnType<typeof setTimeout> | undefined
/** the icon for `t`, at once */
export function syncIcon(t: Theme) { clearTimeout(timer); set(iconSvg(t), png(t, null, 0)) }

/** the ink floods the tab icon too: a circle of the new theme grows from its top right corner (where the switch sits) over `ms` */
export function inkIcon(next: Theme, ms: number) {
  clearTimeout(timer)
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
