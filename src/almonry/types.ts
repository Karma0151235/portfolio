/**
 * What is on the desk. Everything put on a page is measured in points from the top left of the page as it is shown,
 * with x, y, w, h the mark before its own quarter-turn (`rot`) about its centre.
 */
export type Turn = 0 | 90 | 180 | 270
type Place = { id: string; x: number; y: number; w: number; h: number; rot: Turn }
export type Face = 'sans' | 'serif' | 'mono'
export type Text = Place & { kind: 'text'; text: string; size: number; face: Face; bold: boolean; color: string }
export type Box = Place & { kind: 'box'; fill: string; alpha: number }
export type Stroke = Place & { kind: 'ink'; /** each a run of x, y pairs, 0 to 1 across the mark */ lines: number[][]; width: number; color: string }
export type Picture = Place & { kind: 'image'; asset: string }
export type Mark = Text | Box | Stroke | Picture

export type Page = {
  id: string
  /** the file it came from and its number in it, or null for a blank one */
  doc: string | null; n: number
  /** its visible box in the file's own coordinates, and the turn the file gives it */
  box: [number, number, number, number]; base: Turn
  /** the turn given here, on top of the file's */
  turn: Turn
  marks: Mark[]
}
export type Values = Record<string, string | boolean>
export type Desk = { pages: Page[]; /** what has been typed into each file's form */ forms: Record<string, Values> }

export const turned = (a: number, b: number) => ((((a + b) % 360) + 360) % 360) as Turn
/** the page's size as shown */
export function sizeOf(p: Pick<Page, 'box' | 'base' | 'turn'>): [number, number] {
  const w = p.box[2] - p.box[0], h = p.box[3] - p.box[1]
  return turned(p.base, p.turn) % 180 ? [h, w] : [w, h]
}
/** a quarter turn clockwise, taking everything on the page with it */
export function quarter(p: Page): Page {
  const h = sizeOf(p)[1]
  return {
    ...p, turn: turned(p.turn, 90),
    marks: p.marks.map((m) => { const cx = m.x + m.w / 2, cy = m.y + m.h / 2; return { ...m, x: h - cy - m.w / 2, y: cx - m.h / 2, rot: turned(m.rot, 90) } }),
  }
}

export const LINE = 1.2
/** how far down its line the baseline sits, as a share of the size, matching the browser's own layout */
export const BASE: Record<Face, number> = { sans: 0.946, serif: 0.938, mono: 0.866 }
export const CSS_FACE: Record<Face, string> = { sans: 'Helvetica, Arial, sans-serif', serif: '"Times New Roman", Times, serif', mono: '"Courier New", Courier, monospace' }

let n = 0
export const newId = () => `m${Date.now().toString(36)}${(n++).toString(36)}`
