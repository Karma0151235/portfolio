import type { InstrumentId } from '@/ui/instruments'

/** each instrument as a hairline drawing, in the site's card-and-ink manner */
export function Drawing({ id }: { id: InstrumentId }) {
  switch (id) {
    case 'piano':
      return (
        <svg viewBox="0 0 120 90" aria-hidden="true">
          <path d="M18 74V30q0-12 12-12h60q12 0 12 12v44" />
          <rect x="18" y="52" width="84" height="10" />
          {Array.from({ length: 13 }, (_, i) => <line key={i} x1={18 + (i + 1) * 6} x2={18 + (i + 1) * 6} y1="52" y2="62" />)}
          {[1, 2, 4, 5, 6, 8, 9, 11, 12].map((i) => <rect key={i} x={16.4 + i * 6} y="52" width="3.2" height="6" className="fill" />)}
          <line x1="18" x2="102" y1="40" y2="40" />
          <line x1="24" x2="24" y1="74" y2="82" /><line x1="96" x2="96" y1="74" y2="82" />
        </svg>
      )
    case 'harp':
      return (
        <svg viewBox="0 0 120 90" aria-hidden="true">
          <path d="M36 84V12" />
          <path d="M36 12q30-12 52 6t16 16" />
          <path d="M104 34L40 84" />
          {Array.from({ length: 8 }, (_, i) => {
            // each string hangs from a point on the neck's curve straight down to the soundboard
            const t = 0.1 + i * 0.11, u = 1 - t
            const x = u * u * 36 + 2 * u * t * 66 + t * t * 88, top = u * u * 12 + 2 * u * t * 0 + t * t * 18
            return <line key={i} x1={x} x2={x} y1={top} y2={84 - ((x - 40) * 50) / 64} />
          })}
          <line x1="30" x2="46" y1="84" y2="84" />
        </svg>
      )
    case 'organ':
      return (
        <svg viewBox="0 0 120 90" aria-hidden="true">
          {[28, 40, 54, 66, 54, 40, 28].map((h, i) => {
            const x = 22 + i * 11
            return (
              <g key={i}>
                <rect x={x} y={68 - h} width="8" height={h} rx="1" />
                <path d={`M${x + 1.5} ${68 - h * 0.28}h5`} />
              </g>
            )
          })}
          <rect x="16" y="68" width="88" height="14" />
          <line x1="16" x2="104" y1="74" y2="74" />
        </svg>
      )
    case 'choir':
      return (
        <svg viewBox="0 0 120 90" aria-hidden="true">
          {[[34, 38], [60, 32], [86, 38]].map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r="8" />
              <ellipse cx={x} cy={y + 3.5} rx="1.6" ry="2.2" className="fill" />
              <path d={`M${x - 15} ${y + 44}q0-30 15-30t15 30`} />
            </g>
          ))}
          <path d="M50 64h20l-2 6H52z" />
        </svg>
      )
  }
}
