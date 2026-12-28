import type { PDFDocument, PDFFont, PDFImage, PDFPage } from '@cantoo/pdf-lib'
import { BASE, LINE, sizeOf, turned, type Desk, type Mark, type Page, type Text, type Turn } from './types'

export type Source = { bytes: Uint8Array; password?: string }
export type Asset = { bytes: Uint8Array; type: string }
/** a mistake to show as it is written */
export class Say extends Error {}

type M = [number, number, number, number, number, number]
/** from the page as shown (points, from its bottom left) to the file's own coordinates */
export function toFile([x0, y0, x1, y1]: Page['box'], turn: Turn): M {
  return turn === 90 ? [0, 1, -1, 0, x1, y0] : turn === 180 ? [-1, 0, 0, -1, x1, y1] : turn === 270 ? [0, -1, 1, 0, x0, y1] : [1, 0, 0, 1, x0, y0]
}
const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]

/**
 * Write the desk out as one PDF. If it is a single file with all its pages where they were, that file is changed in
 * place, so its links, outline and form survive; otherwise the pages are copied into a new one, and nothing of the
 * pages left out goes with them. `picture` draws text the standard PDF fonts have no letters for.
 */
export async function write(desk: Desk, docs: Record<string, Source>, assets: Record<string, Asset>, picture: (t: Text) => Promise<Uint8Array>): Promise<Uint8Array> {
  const L = await import('@cantoo/pdf-lib'), pages = desk.pages
  const loaded: Record<string, PDFDocument> = {}
  for (const id of new Set(pages.flatMap((p) => (p.doc ? [p.doc] : [])))) {
    const d = (loaded[id] = await L.PDFDocument.load(docs[id].bytes.slice(), { password: docs[id].password ?? '', updateMetadata: false }))
    if (d.isEncrypted && docs[id].password === undefined) throw new Say('That file is locked, so it can’t be changed.')
    await fill(L, d, desk.forms[id] ?? {})
  }
  const only = pages[0]?.doc, whole = !!only && pages.length === loaded[only].getPageCount() && pages.every((p, i) => p.doc === only && p.n === i)
  const out = whole ? loaded[only] : await L.PDFDocument.create()
  const made: PDFPage[] = whole ? out.getPages() : new Array(pages.length)
  if (!whole) {
    for (const [id, src] of Object.entries(loaded)) {
      // a copied page can't keep a live form, so what was filled in becomes part of the page
      if (Object.keys(desk.forms[id] ?? {}).length) try { src.getForm().flatten() } catch { throw new Say('That form couldn’t be combined with other pages. Save it on its own first.') }
      // each pass copies a page once; a page that was duplicated is copied again in the next, so the two stay separate
      let left = pages.flatMap((p, i) => (p.doc === id ? [i] : []))
      while (left.length) {
        const seen = new Set<number>(), now = left.filter((i) => !seen.has(pages[i].n) && seen.add(pages[i].n))
        const got = await out.copyPages(src, now.map((i) => pages[i].n))
        now.forEach((i, k) => { made[i] = got[k] }); left = left.filter((i) => !now.includes(i))
      }
    }
    for (let i = 0; i < pages.length; i++) made[i] = made[i] ? out.addPage(made[i]) : out.addPage(blank(pages[i]))
  }

  const fonts = new Map<string, Promise<PDFFont>>(), images = new Map<string, Promise<PDFImage>>()
  const S = L.StandardFonts, FACE = { sans: [S.Helvetica, S.HelveticaBold], serif: [S.TimesRoman, S.TimesRomanBold], mono: [S.Courier, S.CourierBold] }
  const font = (t: Text) => { const f = FACE[t.face][+t.bold]; if (!fonts.has(f)) fonts.set(f, out.embedFont(f)); return fonts.get(f)! }
  const image = (key: string, a: () => Promise<Asset>) => {
    if (!images.has(key)) images.set(key, a().then((x) => (x.type === 'image/jpeg' ? out.embedJpg(x.bytes) : out.embedPng(x.bytes))))
    return images.get(key)!
  }
  const push = (pg: PDFPage, m: M) => pg.pushOperators(L.concatTransformationMatrix(...m))

  for (let i = 0; i < pages.length; i++) {
    const p = pages[i], pg = made[i], turn = turned(p.base, p.turn), H = sizeOf(p)[1]
    pg.setRotation(L.degrees(turn))
    for (const m of p.marks) {
      const a = (-m.rot * Math.PI) / 180, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a))
      pg.pushOperators(L.pushGraphicsState()); push(pg, toFile(p.box, turn))
      push(pg, [1, 0, 0, 1, m.x + m.w / 2, H - m.y - m.h / 2]); push(pg, [c, s, -s, c, 0, 0]); push(pg, [1, 0, 0, 1, -m.w / 2, -m.h / 2])
      await draw(pg, m)
      pg.pushOperators(L.popGraphicsState())
    }
  }
  return out.save()

  /** one mark, with its own bottom left at 0, 0 */
  async function draw(pg: PDFPage, m: Mark) {
    if (m.kind === 'box') pg.drawRectangle({ x: 0, y: 0, width: m.w, height: m.h, color: L.rgb(...rgbOf(m.fill)), opacity: m.alpha })
    else if (m.kind === 'image') pg.drawImage(await image(m.asset, async () => assets[m.asset]), { x: 0, y: 0, width: m.w, height: m.h })
    else if (m.kind === 'ink') {
      pg.pushOperators(L.setStrokingRgbColor(...rgbOf(m.color)), L.setLineWidth(m.width), L.setLineCap(L.LineCapStyle.Round), L.setLineJoin(L.LineJoinStyle.Round))
      for (const l of m.lines) {
        for (let k = 0; k < l.length; k += 2) pg.pushOperators((k ? L.lineTo : L.moveTo)(l[k] * m.w, (1 - l[k + 1]) * m.h))
        if (l.length === 2) pg.pushOperators(L.lineTo(l[0] * m.w, (1 - l[1]) * m.h))
        pg.pushOperators(L.stroke())
      }
    } else {
      const f = await font(m), lines = m.text.split('\n')
      // asked first: the library quietly swaps a letter the font lacks for another
      if (has(f, m.text)) lines.forEach((l, k) => { if (l) pg.drawText(l, { x: 0, y: m.h - (BASE[m.face] + k * LINE) * m.size, size: m.size, font: f, color: L.rgb(...rgbOf(m.color)) }) })
      else pg.drawImage(await image(`text:${m.id}:${i32(JSON.stringify(m))}`, async () => ({ bytes: await picture(m), type: 'image/png' })), { x: 0, y: 0, width: m.w, height: m.h })
    }
  }
}
const has = (f: PDFFont, s: string) => { const set = new Set(f.getCharacterSet()); return [...s].every((c) => c === '\n' || set.has(c.codePointAt(0)!)) }
const i32 = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h }
const blank = (p: Page): [number, number] => [p.box[2] - p.box[0], p.box[3] - p.box[1]]

async function fill(L: typeof import('@cantoo/pdf-lib'), d: PDFDocument, values: Record<string, string | boolean>): Promise<void> {
  const names = Object.keys(values)
  if (!names.length) return
  const form = d.getForm(), latin = await d.embedFont(L.StandardFonts.Helvetica)
  for (const name of names) {
    const v = values[name], f = form.getFieldMaybe(name)
    if (!f) continue
    if (f instanceof L.PDFTextField && !has(latin, String(v))) throw new Say(`The box “${name}” in the form can only take Latin letters. Clear it and use the Text tool there instead.`)
    try {
      if (f instanceof L.PDFTextField) f.setText(String(v))
      else if (f instanceof L.PDFCheckBox) { if (v) f.check(); else f.uncheck() }
      else if (f instanceof L.PDFDropdown || f instanceof L.PDFOptionList) { if (v) f.select(String(v)); else f.clear() }
      else if (f instanceof L.PDFRadioGroup && typeof v === 'string' && v) f.select(v)
    } catch { throw new Say(`The box “${name}” in the form wouldn’t take that. Clear it and use the Text tool there instead.`) }
  }
  form.updateFieldAppearances(latin)
}
