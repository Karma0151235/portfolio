import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'
import type { Source } from './save'
import { newId, turned, type Face, type Page, type Turn } from './types'

export type Opened = { id: string; name: string; pdf: PDFDocumentProxy; source: Source; pages: Page[] }
export type Field = { name: string; kind: 'text' | 'lines' | 'check' | 'radio' | 'choice'; value: string | boolean; on?: string; options?: { value: string; label: string }[]; x: number; y: number; w: number; h: number; max?: number }
export type Line = { text: string; x: number; y: number; w: number; size: number; face: Face; bold: boolean }

const reader = () => import('pdfjs-dist/legacy/build/pdf.mjs').then((m) => { m.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs'; return m })

/** open a PDF from this device. `ask` is called for a password, again if it was wrong; null gives up. */
export async function openPdf(name: string, bytes: Uint8Array, ask: (wrong: boolean) => Promise<string | null>): Promise<Opened | null> {
  const lib = await reader(), task = lib.getDocument({ data: bytes.slice(), cMapUrl: '/pdfjs/cmaps/', standardFontDataUrl: '/pdfjs/standard_fonts/', wasmUrl: '/pdfjs/wasm/', iccUrl: '/pdfjs/iccs/', enableXfa: false, fontExtraProperties: true /* the fonts' names, to match changed text to */ })
  let password: string | undefined, gaveUp = false
  task.onPassword = (again: (p: string) => void, why: number) => {
    void ask(why === lib.PasswordResponses.INCORRECT_PASSWORD).then((p) => { if (p === null) { gaveUp = true; void task.destroy() } else { password = p; again(p) } })
  }
  let pdf: PDFDocumentProxy
  try { pdf = await task.promise } catch (e) { if (gaveUp) return null; throw e }
  const id = newId(), pages: Page[] = []
  for (let i = 0; i < pdf.numPages; i++) {
    const p = await pdf.getPage(i + 1)
    pages.push({ id: newId(), doc: id, n: i, box: p.view as Page['box'], base: turned(p.rotate, 0), turn: 0, marks: [] })
  }
  return { id, name, pdf, source: { bytes, password }, pages }
}

let queue: Promise<unknown> = Promise.resolve()
/** draw a page on a canvas `width` pixels wide, one page at a time; `on` says whether it is still wanted */
export function paint(pdf: PDFDocumentProxy, n: number, turn: Turn, canvas: HTMLCanvasElement, width: number, on: () => boolean): Promise<void> {
  const job = queue.then(async () => {
    if (!on()) return
    const page = await pdf.getPage(n + 1), v = page.getViewport({ scale: 1, rotation: turn }), viewport = page.getViewport({ scale: width / v.width, rotation: turn })
    // drawn aside first, so the page on show never blinks
    const c = document.createElement('canvas'); c.width = Math.round(viewport.width); c.height = Math.round(viewport.height)
    await page.render({ canvas: c, viewport, annotationMode: 1 }).promise
    if (!on()) return
    canvas.width = c.width; canvas.height = c.height; canvas.getContext('2d')!.drawImage(c, 0, 0)
  })
  queue = job.catch(() => {})
  return job
}

const at = async (pdf: PDFDocumentProxy, n: number, turn: Turn): Promise<[PDFPageProxy, ReturnType<PDFPageProxy['getViewport']>]> => { const p = await pdf.getPage(n + 1); return [p, p.getViewport({ scale: 1, rotation: turn })] }

/** the boxes of the page's form, placed on the page as shown */
export async function fieldsOf(pdf: PDFDocumentProxy, n: number, turn: Turn): Promise<Field[]> {
  const [p, v] = await at(pdf, n, turn), out: Field[] = []
  for (const a of await p.getAnnotations()) {
    if (a.subtype !== 'Widget' || a.readOnly || a.hidden || !a.fieldName) continue
    const [x1, y1] = v.convertToViewportPoint(a.rect[0], a.rect[1]), [x2, y2] = v.convertToViewportPoint(a.rect[2], a.rect[3]), place = { name: a.fieldName as string, x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) }
    const said = Array.isArray(a.fieldValue) ? (a.fieldValue[0] ?? '') : (a.fieldValue ?? '')
    if (a.fieldType === 'Tx') out.push({ ...place, kind: a.multiLine ? 'lines' : 'text', value: String(said), max: a.maxLen || undefined })
    else if (a.fieldType === 'Ch') out.push({ ...place, kind: 'choice', value: String(said), options: (a.options ?? []).map((o: { exportValue: string; displayValue: string }) => ({ value: o.exportValue, label: o.displayValue })) })
    else if (a.fieldType === 'Btn' && a.checkBox) out.push({ ...place, kind: 'check', value: !!a.fieldValue && a.fieldValue !== 'Off' })
    else if (a.fieldType === 'Btn' && a.radioButton) out.push({ ...place, kind: 'radio', value: String(said), on: a.buttonValue })
  }
  return out
}

/** which of the three faces a font is nearest to: by its name, and failing that by the family the reader gives it */
export function faceOf(name: string, family: string): Face {
  if (/mono|courier|consol|menlo|typewriter|cmtt/i.test(name)) return 'mono'
  if (/sans|helvet|arial|calibri|verdana|inter|roboto|futura|gill|open|lato|cmss/i.test(name)) return 'sans'
  if (/serif|times|roman|georgia|garamond|cambria|charter|palat|book|minion|caslon|baskerville|century|tinos|lora|merriweather|didot|bodoni|cmr|cmbx|sfrm|lmr|nimbusrom/i.test(name)) return 'serif'
  return /mono/.test(family) ? 'mono' : /(^|[^-])serif/.test(family.replace(/sans-serif/g, '')) ? 'serif' : 'sans'
}

type Bit = { str: string; x: number; y: number; w: number; size: number; font: string }
/** pieces of text on one baseline and close together, joined into the lines a person sees */
export function joinLines(bits: Bit[]): Bit[] {
  const out: Bit[] = []
  for (const b of bits) {
    const l = out[out.length - 1], gap = l ? b.x - (l.x + l.w) : 0
    if (l && Math.abs(l.y - b.y) < l.size * 0.2 && Math.abs(l.size - b.size) < 0.6 && l.font === b.font && gap > -l.size * 0.3 && gap < l.size * 0.9) {
      const space = gap > l.size * 0.15 && !l.str.endsWith(' ') && !b.str.startsWith(' ') ? ' ' : ''
      l.str += space + b.str; l.w = b.x + b.w - l.x
    } else if (b.str.trim()) out.push({ ...b })
  }
  return out.map((l) => ({ ...l, str: l.str.trimEnd() }))
}
/** the lines of text already on the page that run level as it is shown */
export async function linesOf(pdf: PDFDocumentProxy, n: number, turn: Turn): Promise<Line[]> {
  const lib = await reader(), [p, v] = await at(pdf, n, turn), text = await p.getTextContent(), bits: Bit[] = []
  for (const i of text.items) {
    if (!('str' in i) || !i.str) continue
    const m = lib.Util.transform(v.transform, i.transform) as number[], size = Math.hypot(m[2], m[3])
    if (size > 2 && Math.abs(Math.atan2(m[1], m[0])) < 0.02) bits.push({ str: i.str, x: m[4], y: m[5], w: i.width, size, font: i.fontName })
  }
  return joinLines(bits).map((b) => {
    let name = ''
    try { name = (p.commonObjs.get(b.font) as { name?: string } | null)?.name ?? '' } catch { /* not drawn yet: the family alone will do */ }
    return { text: b.str, x: b.x, y: b.y, w: b.w, size: Math.round(b.size * 10) / 10, face: faceOf(name, text.styles[b.font]?.fontFamily ?? ''), bold: /bold|black|heavy|-bd|bx\d/i.test(name) }
  })
}

/** a picture from this device, as a PNG or JPEG the PDF can hold, no larger than it needs to be */
export async function openImage(file: Blob): Promise<{ bytes: Uint8Array; type: string; w: number; h: number }> {
  const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 2400 / Math.max(b.width, b.height))
  const c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k)
  c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height)
  const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', blob = await new Promise<Blob | null>((r) => c.toBlob(r, type, 0.9))
  if (!blob) throw new Error('could not read the picture')
  return { bytes: new Uint8Array(await blob.arrayBuffer()), type, w: c.width, h: c.height }
}
