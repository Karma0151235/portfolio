import { BASE, CSS_FACE, LINE, type Text } from './types'

let pen: CanvasRenderingContext2D | null = null
const fontOf = (t: Pick<Text, 'size' | 'face' | 'bold'>) => `${t.bold ? 'bold ' : ''}${t.size}px ${CSS_FACE[t.face]}`
/** the text with the width and height it needs, its top left corner (as it reads) staying where it is */
export function fitted(t: Text): Text {
  pen ??= document.createElement('canvas').getContext('2d')!
  pen.font = fontOf(t)
  const lines = t.text.split('\n'), w = Math.max(t.size * 0.5, ...lines.map((l) => pen!.measureText(l).width)) + 1, h = lines.length * t.size * LINE
  return grown(t, w, h)
}
/** a mark at a new size, keeping its own top left corner in place whichever way it is turned */
export function grown<M extends { x: number; y: number; w: number; h: number; rot: number }>(m: M, w: number, h: number): M {
  const a = (m.rot * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), dx = (w - m.w) / 2, dy = (h - m.h) / 2
  const cx = m.x + m.w / 2 + dx * c - dy * s, cy = m.y + m.h / 2 + dx * s + dy * c
  return { ...m, x: cx - w / 2, y: cy - h / 2, w, h }
}
/** the text as a picture, for letters the standard PDF fonts don't have */
export async function pictureOf(t: Text): Promise<Uint8Array> {
  const k = 4, c = document.createElement('canvas'), g = c.getContext('2d')!
  c.width = Math.ceil(t.w * k); c.height = Math.ceil(t.h * k)
  g.scale(k, k); g.font = fontOf(t); g.fillStyle = t.color
  t.text.split('\n').forEach((l, i) => g.fillText(l, 0, (BASE[t.face] + i * LINE) * t.size))
  return new Uint8Array(await (await new Promise<Blob>((r, x) => c.toBlob((b) => (b ? r(b) : x(new Error('no picture')))))).arrayBuffer())
}
