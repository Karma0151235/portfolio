import { BASE, CSS_FACE, LINE, sizeOf, type Mark, type Page } from './types'

const points = (l: number[], w: number, h: number) => { let d = ''; for (let i = 0; i < l.length; i += 2) d += `${i ? 'L' : 'M'}${(l[i] * w).toFixed(2)} ${(l[i + 1] * h).toFixed(2)}`; return l.length === 2 ? `${d}h.01` : d }

export const turnOf = (m: Mark) => `translate(${m.x + m.w / 2} ${m.y + m.h / 2}) rotate(${m.rot}) translate(${-m.w / 2} ${-m.h / 2})`
/** one mark, drawn as it will be saved */
export function Drawn({ m, urls }: { m: Mark; urls: Record<string, string> }) {
  if (m.kind === 'box') return <rect width={m.w} height={m.h} fill={m.fill} fillOpacity={m.alpha} />
  if (m.kind === 'image') return <image href={urls[m.asset]} width={m.w} height={m.h} preserveAspectRatio="none" />
  if (m.kind === 'ink') return <>{m.lines.map((l, i) => <path key={i} d={points(l, m.w, m.h)} fill="none" stroke={m.color} strokeWidth={m.width} strokeLinecap="round" strokeLinejoin="round" />)}</>
  return <text fill={m.color} fontFamily={CSS_FACE[m.face]} fontSize={m.size} fontWeight={m.bold ? 700 : 400} xmlSpace="preserve">{m.text.split('\n').map((l, i) => <tspan key={i} x={0} y={(BASE[m.face] + i * LINE) * m.size}>{l}</tspan>)}</text>
}
/** everything put on a page, for its small picture in the grid */
export function Marks({ page, urls }: { page: Page; urls: Record<string, string> }) {
  const [w, h] = sizeOf(page)
  return <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">{page.marks.map((m) => <g key={m.id} transform={turnOf(m)}><Drawn m={m} urls={urls} /></g>)}</svg>
}
