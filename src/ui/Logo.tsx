import { useId } from 'react'
import { LOGOS, type LogoId } from '@/logos'
import { darkLogo } from '@/logos/darken'
import { DrawIn } from './DrawIn'
import styles from './logo.module.css'

type Props = {
  id: LogoId
  /** 'scroll': the outline sketches itself in once it is visible (on load or on scroll); complete without JS or under reduced motion */
  draw?: 'scroll' | 'none'
  className?: string
  /** decorative copies (e.g. a header watermark) are hidden from assistive tech */
  decorative?: boolean
  strokeWidth?: number
  /** one colour, its first, in place of the gradient: a gradient across a small crest muddies its detail */
  solid?: boolean
}

/**
 * Each brand colour as a pair of custom properties, the colour (--l0) and its dark-mode partner (--d0): the ink's own
 * recolouring of it, brightened to read on the dark paper; the stylesheet points --k0 at whichever the theme wants.
 */
const palette = (colors: string[]) =>
  Object.fromEntries(colors.flatMap((c, i) => [[`--l${i}`, c], [`--d${i}`, darkLogo(c)]])) as React.CSSProperties
const k = (i: number) => `var(--k${i})`

/** An organisation's logo as outlines only, stroked in its brand colour (a gradient when it has several). Server-rendered: no path data ships to the client. */
export function Logo({ id, draw = 'none', className, decorative, strokeWidth = 0.9, solid }: Props) {
  const logo = LOGOS[id]
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const [, , w] = logo.viewBox.split(' ').map(Number)
  const multi = logo.colors.length > 1 && !logo.tones && !solid
  const stroke = multi ? `url(#g${uid})` : k(0)
  const svg = (
    <svg viewBox={logo.viewBox} className={`${styles.logo} ${draw === 'scroll' ? styles.draw : ''} ${className ?? ''}`}
      role={decorative ? undefined : 'img'} aria-label={decorative ? undefined : logo.name} aria-hidden={decorative || undefined}
      preserveAspectRatio="xMidYMid meet" style={palette(logo.colors)}>
      {multi && (
        <defs>
          <linearGradient id={`g${uid}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2="0">
            {logo.colors.map((_, i) => <stop key={i} offset={i / (logo.colors.length - 1)} style={{ stopColor: k(i) }} />)}
          </linearGradient>
        </defs>
      )}
      <g fill="none" style={{ stroke }} strokeWidth={strokeWidth} strokeLinejoin="round" vectorEffect="non-scaling-stroke">
        {logo.paths.map((d, i) => <path key={i} d={d} pathLength={1} vectorEffect="non-scaling-stroke" style={{ ...(logo.tones ? { stroke: k(logo.tones[i]) } : {}), ...(draw === 'scroll' ? { '--i': i } : {}) } as React.CSSProperties} />)}
      </g>
    </svg>
  )
  return draw === 'scroll' ? <DrawIn className={styles.wrap}>{svg}</DrawIn> : svg
}
