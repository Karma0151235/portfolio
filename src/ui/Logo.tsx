import { useId } from 'react'
import { LOGOS, type LogoId } from '@/logos'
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

/** An organisation's logo as outlines only, stroked in its brand colour (a gradient when it has several). Server-rendered: no path data ships to the client. */
export function Logo({ id, draw = 'none', className, decorative, strokeWidth = 1.4 }: Props) {
  const logo = LOGOS[id]
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const [, , w] = logo.viewBox.split(' ').map(Number)
  const multi = logo.colors.length > 1
  const stroke = multi ? `url(#g${uid})` : logo.colors[0]
  const svg = (
    <svg viewBox={logo.viewBox} className={`${styles.logo} ${draw === 'scroll' ? styles.draw : ''} ${className ?? ''}`}
      role={decorative ? undefined : 'img'} aria-label={decorative ? undefined : logo.name} aria-hidden={decorative || undefined}
      preserveAspectRatio="xMidYMid meet">
      {multi && (
        <defs>
          <linearGradient id={`g${uid}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2="0">
            {logo.colors.map((c, i) => <stop key={i} offset={i / (logo.colors.length - 1)} stopColor={c} />)}
          </linearGradient>
        </defs>
      )}
      <g fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" vectorEffect="non-scaling-stroke">
        {logo.paths.map((d, i) => <path key={i} d={d} pathLength={1} vectorEffect="non-scaling-stroke" style={draw === 'scroll' ? ({ '--i': i } as React.CSSProperties) : undefined} />)}
      </g>
    </svg>
  )
  return draw === 'scroll' ? <DrawIn className={styles.wrap}>{svg}</DrawIn> : svg
}
