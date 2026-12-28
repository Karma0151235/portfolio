import { degrees, PDFDocument, StandardFonts } from '@cantoo/pdf-lib'
import { faceOf, joinLines } from './open'
import { toFile, write } from './save'
import { quarter, sizeOf, type Mark, type Page } from './types'

const page = (n: number, o: Partial<Page> = {}): Page => ({ id: `p${n}`, doc: 'a', n, box: [0, 0, 200, 300], base: 0, turn: 0, marks: [], ...o })
async function make(pages = 3, form = false) {
  const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica)
  for (let i = 0; i < pages; i++) d.addPage([200 + i, 300]).drawText(`Page ${i + 1}`, { x: 20, y: 250, size: 12, font: f })
  if (form) { const t = d.getForm().createTextField('Name'); t.addToPage(d.getPage(0), { x: 20, y: 100, width: 100, height: 20 }); const c = d.getForm().createCheckBox('Agree'); c.addToPage(d.getPage(0), { x: 20, y: 60, width: 12, height: 12 }) }
  return { bytes: await d.save() }
}
const none = async () => { throw new Error('no picture needed') }
const text = (t: string): Mark => ({ id: 't', kind: 'text', x: 10, y: 10, w: 50, h: 12, rot: 0, text: t, size: 10, face: 'sans', bold: false, color: '#000000' })
const sizes = async (b: Uint8Array) => (await PDFDocument.load(b)).getPages().map((p) => p.getWidth())

describe('saving a PDF', () => {
  it('writes the pages in the order they were put, without the ones taken out', async () => {
    const out = await write({ pages: [page(2), page(0)], forms: {} }, { a: await make() }, {}, none)
    expect(await sizes(out)).toEqual([202, 200])
  })
  it('joins files, blanks and a page twice over, and keeps the two copies apart', async () => {
    const b = await make(1), out = await write({ pages: [page(1), page(0, { doc: 'b' }), page(0, { doc: null, box: [0, 0, 400, 500] }), page(1, { marks: [text('Only here')] })], forms: {} }, { a: await make(), b }, {}, none)
    const d = await PDFDocument.load(out)
    expect(d.getPages().map((p) => p.getWidth())).toEqual([201, 200, 400, 201])
    expect(d.getPage(0).ref).not.toBe(d.getPage(3).ref)
  })
  it('fills in a form, and leaves it a form when the file is whole', async () => {
    const a = await make(1, true), out = await write({ pages: [page(0)], forms: { a: { Name: 'Aisha', Agree: true } } }, { a }, {}, none)
    const f = (await PDFDocument.load(out)).getForm()
    expect(f.getTextField('Name').getText()).toBe('Aisha')
    expect(f.getCheckBox('Agree').isChecked()).toBe(true)
  })
  it('draws text the PDF fonts have no letters for as a picture', async () => {
    const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0)), picture = vi.fn(async () => png)
    await write({ pages: [page(0, { marks: [text('Hello')] }), page(1), page(2)], forms: {} }, { a: await make() }, {}, picture)
    expect(picture).not.toHaveBeenCalled()
    await write({ pages: [page(0, { marks: [text('你好')] }), page(1), page(2)], forms: {} }, { a: await make() }, {}, picture)
    expect(picture).toHaveBeenCalledOnce()
  })
  it('keeps the turn the file had, plus the one given here', async () => {
    const d = await PDFDocument.create(); d.addPage([200, 300]).setRotation(degrees(90))
    const out = await write({ pages: [page(0, { base: 90, turn: 90 })], forms: {} }, { a: { bytes: await d.save() } }, {}, none)
    expect((await PDFDocument.load(out)).getPage(0).getRotation().angle).toBe(180)
  })
})

describe('turning a page', () => {
  it('finds the bottom left of the page as shown, whichever way it is turned', () => {
    const box: Page['box'] = [10, 20, 210, 320]
    expect(([0, 90, 180, 270] as const).map((t) => toFile(box, t).slice(4))).toEqual([[10, 20], [210, 20], [210, 320], [10, 320]])
  })
  it('takes its marks with it, and four quarters bring everything back', () => {
    const p = page(0, { marks: [text('x')] }), once = quarter(p)
    expect(sizeOf(once)).toEqual([300, 200])
    expect(once.marks[0].rot).toBe(90)
    const back = quarter(quarter(quarter(once)))
    expect(back.marks[0]).toMatchObject({ x: 10, y: 10, rot: 0 }); expect(back.turn).toBe(0)
  })
})

describe('reading the text already there', () => {
  it('tells a serif from a sans by the font\'s name, and falls back on its family', () => {
    expect(['ABCDEF+XCharter-Bold', 'HelveticaNeue-Roman', 'LMMono10', 'CMR10'].map((n) => faceOf(n, ''))).toEqual(['serif', 'sans', 'mono', 'serif'])
    expect([faceOf('F1', 'serif'), faceOf('F1', 'sans-serif')]).toEqual(['serif', 'sans'])
  })
  it('joins the pieces of a line, and keeps two columns apart', () => {
    const b = (str: string, x: number, w: number) => ({ str, x, y: 100, w, size: 10, font: 'f' })
    expect(joinLines([b('Hello', 0, 25), b('there', 28, 25), b('2026', 300, 20)]).map((l) => l.str)).toEqual(['Hello there', '2026'])
  })
})
