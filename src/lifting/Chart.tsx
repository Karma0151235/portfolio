'use client'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import styles from './lifting.module.css'

export type Point = { x: string; y: number; tip: ReactNode; red?: boolean; say?: string; faint?: boolean }
export type ChartSpec = {
  from: string; to: string; label: string; alt: string; points: Point[]
  /** dots alone, no line through them */
  scatter?: boolean
  /** where the scale starts, when it isn't just under the lowest point */
  min?: number
  /** the named point's label sits under it */
  under?: boolean
  /** a stepped line over the dots, with its name at the end */
  steps?: { points: { x: string; y: number }[]; label: string }
  /** a strip of bars below, on its own scale; `y2` stacks a second kind on top */
  bars?: { label: string; key?: [string, string]; items: { x: string; y: number; y2?: number }[] }
  band?: { a: string; b: string; label: string }
}

const T = (d: string) => +new Date(`${d}T12:00`)
/** round values across a range, about n of them */
export function ticks(a: number, b: number, n = 4): number[] {
  const s = (b - a) / n || 1, p = 10 ** Math.floor(Math.log10(s)), k = [1, 2, 2.5, 5, 10].map((q) => q * p).find((q) => q >= s)!
  const out: number[] = []
  for (let v = Math.ceil(a / k) * k; v <= b + 1e-9; v += k) out.push(+v.toFixed(4))
  return out
}

/** One graph: a line or dots, and under it a strip of bars. They share the dates and nothing else. */
export function Chart({ spec: s }: { spec: ChartSpec }) {
  const host = useRef<HTMLDivElement>(null), tip = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(0), [seen, setSeen] = useState(false), [at, setAt] = useState<number | null>(null)
  useLayoutEffect(() => {
    const el = host.current!, measure = () => setW(Math.max(300, el.clientWidth))
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure); ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // drawn once it is in view
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') { const t = setTimeout(() => setSeen(true)); return () => clearTimeout(t) }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { rootMargin: '0px 0px -15% 0px' })
    io.observe(host.current!)
    return () => io.disconnect()
  }, [])

  const phone = W < 560, l = 40, r = 14, top = 26, h1 = (phone ? 190 : 235) + (s.bars ? 0 : 110), gap = 48, h2 = s.bars ? 84 : 0
  const foot = s.bars ? top + h1 + gap + h2 : top + h1, H = foot + 28
  const x0 = T(s.from), x1 = T(s.to), X = (d: string) => l + ((T(d) - x0) / (x1 - x0)) * (W - l - r)
  const ys = s.points.map((p) => p.y), hi = Math.max(...ys, ...(s.steps?.points ?? []).map((p) => p.y)), lo = Math.min(...ys), pad = (Math.max(...ys) - lo) * 0.14 || 5
  const a = s.min ?? lo - pad, b = hi + pad, Y = (v: number) => top + h1 - ((v - a) / (b - a)) * h1
  const most = s.bars ? Math.max(...s.bars.items.map((q) => q.y + (q.y2 ?? 0))) : 1
  const wide = s.bars ? Math.max(3, Math.min(22, ((W - l - r) / s.bars.items.length) * 0.62)) : 0
  const delay = (d: string) => ({ '--d': `${(0.1 + ((X(d) - l) / (W - l - r)) * 0.7).toFixed(2)}s` }) as CSSProperties
  const said = s.points.find((p) => p.say), sx = said ? X(said.x) : 0, end = sx > W - 150
  const years = Array.from({ length: +s.to.slice(0, 4) - +s.from.slice(0, 4) }, (_, i) => +s.from.slice(0, 4) + 1 + i)
  const p = at === null ? null : s.points[at]

  useLayoutEffect(() => {
    const el = tip.current; if (!el || !p) return
    const x = X(p.x)
    el.style.transform = `translate(${Math.max(0, Math.min(W - el.offsetWidth, x - el.offsetWidth / 2))}px, ${Math.max(-10, Y(p.y) - el.offsetHeight - 14)}px)`
  })
  const point = (e: React.PointerEvent) => {
    const x = e.clientX - host.current!.getBoundingClientRect().left
    setAt(s.points.reduce((k, q, i) => (Math.abs(X(q.x) - x) < Math.abs(X(s.points[k].x) - x) ? i : k), 0))
  }
  const key = (e: React.KeyboardEvent) => {
    const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!k) return
    e.preventDefault(); setAt((n) => Math.max(0, Math.min(s.points.length - 1, (n ?? s.points.length - 1 - k) + k)))
  }

  return (
    <div ref={host} className={styles.chart} style={{ minHeight: H }} tabIndex={0} role="group" aria-label={`${s.alt}. Left and right arrows read each point.`}
      onPointerMove={point} onPointerDown={point} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onKeyDown={key}>
      {W > 0 && seen && (
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          {s.band && <><rect className={styles.band} x={X(s.band.a)} y={top - 8} width={X(s.band.b) - X(s.band.a)} height={foot - top + 8} /><text className={styles.red} x={(X(s.band.a) + X(s.band.b)) / 2} y={top + 8} textAnchor="middle">{s.band.label}</text></>}
          {ticks(a, b).map((v) => <g key={v}><line className={styles.rule} x1={l} x2={W - r} y1={Y(v)} y2={Y(v)} /><text x={l - 9} y={Y(v) + 4} textAnchor="end">{v}</text></g>)}
          <text className={styles.cap} x={l} y={11}>{s.label}</text>
          {years.map((y) => <text key={y} x={X(`${y}-01-01`)} y={H - 6} textAnchor="middle">{y}</text>)}
          {s.bars && (
            <>
              <text className={styles.cap} x={l} y={top + h1 + gap - 14}>{s.bars.label}</text>
              {s.bars.key && (
                <g transform={`translate(${phone ? l : l + 160} ${top + h1 + gap - (phone ? 31 : 14)})`}>
                  <rect className={styles.bar} y={-9} width={10} height={10} rx={2} /><text x={15}>{s.bars.key[0]}</text>
                  <rect className={styles.bar2} x={78} y={-9} width={10} height={10} rx={2} /><text x={93}>{s.bars.key[1]}</text>
                </g>
              )}
              <text x={l - 9} y={top + h1 + gap + 4} textAnchor="end">{most}</text><text x={l - 9} y={foot + 1} textAnchor="end">0</text>
              {s.bars.items.map((q) => {
                const h = (q.y / most) * h2, u = ((q.y2 ?? 0) / most) * h2
                return (
                  <g key={q.x} className={styles.rise} style={delay(q.x)}>
                    <rect className={styles.bar} x={X(q.x) - wide / 2} y={foot - h} width={wide} height={h} rx={2} />
                    {u > 1.5 && <rect className={styles.bar2} x={X(q.x) - wide / 2} y={foot - h - u} width={wide} height={u - 1.5} rx={2} />}
                  </g>
                )
              })}
            </>
          )}
          {s.steps && (
            <>
              <path className={styles.line} pathLength={1} d={s.steps.points.map((q, i) => (i ? `H${X(q.x)}V${Y(q.y)}` : `M${X(q.x)} ${Y(q.y)}`)).join('') + `H${W - r}`} />
              <text className={`${styles.cap} ${styles.late} ${styles.halo}`} x={W - r} y={Y(s.steps.points.at(-1)!.y) + 17} textAnchor="end">{s.steps.label}</text>
            </>
          )}
          {!s.scatter && <path className={styles.line} pathLength={1} d={s.points.map((q, i) => `${i ? 'L' : 'M'}${X(q.x)} ${Y(q.y)}`).join('')} />}
          {s.points.map((q, i) => <circle key={i} className={`${styles.dot} ${q.red ? styles.dotRed : q.faint ? styles.dotFaint : ''}`} style={delay(q.x)} cx={X(q.x)} cy={Y(q.y)} r={q.red ? 6 : 4} />)}
          {said && <text className={`${styles.said} ${styles.late} ${styles.halo}`} x={end ? Math.min(sx + 8, W - 4) : sx} y={Y(said.y) + (s.under ? 27 : -13)} textAnchor={end ? 'end' : 'middle'}>{said.say}</text>}
          {p && <line className={styles.hair} x1={X(p.x)} x2={X(p.x)} y1={top} y2={foot} />}
        </svg>
      )}
      <div ref={tip} className={styles.tip} role="status" data-on={p ? '' : undefined}>{p?.tip}</div>
    </div>
  )
}
