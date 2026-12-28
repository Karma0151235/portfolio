import { rng } from '@/sketch/rng'

/** A small seeded axonometric massing study: each product gets its own drawing. */
export function Plate({ seed }: { seed: string }) {
  const r = rng(seed.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 2147483647)
  const n = 3 + Math.floor(r() * 4)
  const iso = (x: number, y: number, z: number) => [60 + (x - y) * 8.66, 58 + (x + y) * 5 - z * 10] as const
  // no two blocks on one plot, so none cuts through another
  const taken = new Set<string>(), blocks: { x: number; y: number; h: number; red: boolean }[] = []
  for (let k = 0; blocks.length < n && k < 60; k++) {
    const x = Math.floor(r() * 5) - 2, y = Math.floor(r() * 5) - 2, h = 0.6 + r() * 2.6
    if (taken.has(`${x},${y}`)) continue
    taken.add(`${x},${y}`); blocks.push({ x, y, h, red: false })
  }
  blocks.sort((a, b) => a.x + a.y - (b.x + b.y))
  blocks[Math.floor(r() * blocks.length)].red = true
  const face = (pts: (readonly [number, number])[]) => pts.map((p) => p.join(',')).join(' ')
  return (
    <svg viewBox="0 0 120 84" aria-hidden="true">
      <polygon points={face([iso(-3, -3, 0), iso(3, -3, 0), iso(3, 3, 0), iso(-3, 3, 0)])} fill="none" stroke="var(--ink)" strokeOpacity=".25" strokeDasharray="1.5 2.5" />
      {blocks.map((b, i) => {
        const { x, y, h } = b, c = b.red ? 'var(--red)' : 'var(--ink)'
        return (
          <g key={i} stroke={c} strokeWidth=".8" strokeLinejoin="round">
            <polygon points={face([iso(x, y, h), iso(x + 1, y, h), iso(x + 1, y + 1, h), iso(x, y + 1, h)])} fill="#FBFAF6" />
            <polygon points={face([iso(x, y + 1, 0), iso(x + 1, y + 1, 0), iso(x + 1, y + 1, h), iso(x, y + 1, h)])} fill="#f3f4f8" />
            <polygon points={face([iso(x + 1, y, 0), iso(x + 1, y + 1, 0), iso(x + 1, y + 1, h), iso(x + 1, y, h)])} fill="#e8eaf2" />
          </g>
        )
      })}
    </svg>
  )
}
