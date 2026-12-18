import { useId } from 'react'
import { LOGOS, type LogoId } from '@/logos'
import { darkStroke } from '@/logos/darken'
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
}

/**
 * Each brand colour as a pair of custom properties, the colour (--l0) and its dark-mode partner (--d0), lightened just
 * enough to read on the ink paper; the stylesheet points --k0 at whichever the theme wants.
 */
const palette = (colors: string[]) =>
  Object.fromEntries(colors.flatMap((c, i) => [[`--l${i}`, c], [`--d${i}`, darkStroke(c)]])) as React.CSSProperties
const k = (i: number) => `var(--k${i})`

/** An organisation's logo as outlines only, stroked in its brand colour (a gradient when it has several). Server-rendered: no path data ships to the client. */
export function Logo({ id, draw = 'none', className, decorative, strokeWidth = 0.9 }: Props) {
  const logo = LOGOS[id]
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const [, , w] = logo.viewBox.split(' ').map(Number)
  const multi = logo.colors.length > 1
  const stroke = multi ? `url(#g${uid})` : k(0)
  if (logo.seal) return <Seal logo={logo} uid={uid} draw={draw} className={className} decorative={decorative} strokeWidth={strokeWidth} />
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
        {logo.paths.map((d, i) => <path key={i} d={d} pathLength={1} vectorEffect="non-scaling-stroke" style={draw === 'scroll' ? ({ '--i': i } as React.CSSProperties) : undefined} />)}
      </g>
    </svg>
  )
  return draw === 'scroll' ? <DrawIn className={styles.wrap}>{svg}</DrawIn> : svg
}

/** our own seal: two rings, the ring text set round the inner one, and the glyph in the middle */
function Seal({ logo, uid, draw, className, decorative, strokeWidth }: { logo: (typeof LOGOS)[LogoId]; uid: string; draw: Props['draw']; className?: string; decorative?: boolean; strokeWidth: number }) {
  const s = logo.seal!
  const svg = (
    <svg viewBox="0 0 100 100" className={`${styles.logo} ${draw === 'scroll' ? styles.draw : ''} ${className ?? ''}`}
      role={decorative ? undefined : 'img'} aria-label={decorative ? undefined : logo.name} aria-hidden={decorative || undefined} style={palette(logo.colors)}>
      <defs><path id={`r${uid}`} d="M50 50 m-34 0 a34 34 0 1 1 68 0 a34 34 0 1 1 -68 0" /></defs>
      <g fill="none" style={{ stroke: k(0) }} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
        <circle cx="50" cy="50" r="44" pathLength={1} vectorEffect="non-scaling-stroke" />
        <circle cx="50" cy="50" r="26" pathLength={1} vectorEffect="non-scaling-stroke" style={{ '--i': 1 } as React.CSSProperties} />
        <path d={s.glyph} transform="translate(50 50) scale(1.6)" pathLength={1} vectorEffect="non-scaling-stroke" style={{ '--i': 2 } as React.CSSProperties} />
      </g>
      <text fontSize="8.2" letterSpacing="2.4" style={{ fill: k(0) }} fontFamily="var(--sans)"><textPath href={`#r${uid}`}>{s.text}</textPath></text>
    </svg>
  )
  return draw === 'scroll' ? <DrawIn className={styles.wrap}>{svg}</DrawIn> : svg
}
