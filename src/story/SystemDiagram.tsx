import styles from './viewer.module.css'

/** How the product works, as stations on a line with a vermilion packet travelling through. */
export function SystemDiagram({ stations }: { stations: string[] }) {
  const W = 900, bw = 138, gap = (W - bw * stations.length) / Math.max(1, stations.length - 1)
  const xs = stations.map((_, i) => i * (bw + gap))
  const path = `M${bw / 2},40 H${xs[xs.length - 1] + bw / 2}`
  return (
    <figure className={styles.system}>
      <figcaption className="eyebrow">How it works</figcaption>
      <svg viewBox={`-2 0 ${W + 4} 80`} role="img" aria-label={stations.join(' → ')}>
        <path d={path} className={styles.wire} />
        {stations.map((s, i) => (
          <g key={s} data-station transform={`translate(${xs[i]},18)`}>
            <rect width={bw} height={44} rx={7} className={i === stations.length - 1 ? styles.last : undefined} />
            <text x={bw / 2} y={27} textAnchor="middle">{s}</text>
          </g>
        ))}
        <circle r={4.5} className={styles.packet}>
          <animateMotion dur={`${stations.length * 1.1}s`} repeatCount="indefinite" path={path} />
        </circle>
      </svg>
    </figure>
  )
}
