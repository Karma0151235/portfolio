'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { sound } from '@/ui/sound'
import { Editor, type Style, type Tool } from './Editor'
import { Grid, Icon } from './Grid'
import { openImage, openPdf, type Opened } from './open'
import { Say, write, type Asset } from './save'
import { SignPad, type Signature } from './SignPad'
import { fitted, pictureOf } from './text'
import { newId, quarter, sizeOf, type Desk, type Face, type Mark, type Page } from './types'
import styles from './almonry.module.css'

type History = { past: Desk[]; now: Desk; future: Desk[] }
const EMPTY: Desk = { pages: [], forms: {} }, A4: Page['box'] = [0, 0, 595, 842]
const blank = (box: Page['box'] = A4): Page => ({ id: newId(), doc: null, n: 0, box, base: 0, turn: 0, marks: [] })
const TOOLS: [Tool, string, string, string][] = [
  ['move', 'Select', 'M4 2.5l8.5 5-3.7 1-1.9 3.5z', 'Press something you added to move or resize it. Double-click text to edit it.'],
  ['change', 'Change text', 'M2.5 12.5h11M4 9.5l5.5-6 2 2-5.5 6H4z', 'Press a line of text to rewrite it.'],
  ['text', 'Text', 'M3.5 4.5v-1.5h9v1.5M8 3v10M6.2 13h3.6', 'Press where the text should start.'],
  ['draw', 'Draw', 'M2.5 11c2-6 4-7 4.5-4.5S6 12 8 11s2.5-4 5.5-5', 'Draw on the page.'],
  ['highlight', 'Highlight', 'M3 13h10M5 10l5.5-7 2.5 2-5.5 7H5z', 'Drag across what matters.'],
  ['cover', 'Cover', 'M3 4h10v8H3z', 'Drag over what you want hidden from view.'],
]
const INKS = [['#000000', 'Black'], ['#1f3fbf', 'Blue'], ['#b4361c', 'Red']]
const size = (n: number) => (n < 1e6 ? `${Math.max(1, Math.round(n / 1000))} KB` : `${(n / 1e6).toFixed(1)} MB`)
const many = (n: number) => `${n} page${n === 1 ? '' : 's'}`

export function Almonry() {
  const [h, setH] = useState<History>({ past: [], now: EMPTY, future: [] }), desk = h.now, pages = desk.pages
  const [docs, setDocs] = useState<Record<string, Opened>>({}), [assets, setAssets] = useState<Record<string, Asset & { url: string }>>({})
  const [open, setOpen] = useState<string | null>(null), [chosen, setChosen] = useState<Set<string>>(new Set())
  const [tool, setTool] = useState<Tool>('move'), [picked, setPicked] = useState<string | null>(null), [zoom, setZoom] = useState(1)
  const [style, setStyle] = useState<Style>({ size: 12, face: 'sans', bold: false, color: '#000000' })
  const [signing, setSigning] = useState(false), [signature, setSignature] = useState<Signature | null>(null)
  const [busy, setBusy] = useState<string | null>(null), [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null), [over, setOver] = useState(false)
  const [asking, setAsking] = useState<{ name: string; wrong: boolean; done(p: string | null): void } | null>(null)
  const [saved, setSaved] = useState<Desk>(EMPTY)
  const files = useRef<HTMLInputElement>(null), picture = useRef<HTMLInputElement>(null), urlsOf = useRef<string[]>([]), bench = useRef<HTMLDivElement>(null)

  const commit = useCallback((next: (d: Desk) => Desk, same = false) => {
    setNote(null)
    setH((s) => { const now = next(s.now); return now === s.now ? s : { past: same ? s.past : [...s.past.slice(-99), s.now], now, future: [] } })
  }, [])
  const setPages = useCallback((f: (p: Page[]) => Page[], same = false) => commit((d) => ({ ...d, pages: f(d.pages) }), same), [commit])
  const undo = useCallback(() => { setPicked(null); setH((s) => (s.past.length ? { past: s.past.slice(0, -1), now: s.past[s.past.length - 1], future: [s.now, ...s.future] } : s)) }, [])
  const redo = useCallback(() => { setPicked(null); setH((s) => (s.future.length ? { past: [...s.past, s.now], now: s.future[0], future: s.future.slice(1) } : s)) }, [])

  const at = pages.findIndex((p) => p.id === open), page = at >= 0 ? pages[at] : null, pick = page?.marks.find((m) => m.id === picked) ?? null
  const dirty = pages.length > 0 && desk !== saved
  const pdfs = useMemo(() => Object.fromEntries(Object.values(docs).map((d) => [d.id, d.pdf])), [docs]), urls = useMemo(() => Object.fromEntries(Object.entries(assets).map(([k, a]) => [k, a.url])), [assets])
  const setMarks = (id: string, f: (m: Mark[]) => Mark[], same = false) => setPages((ps) => ps.map((p) => (p.id === id ? { ...p, marks: f(p.marks) } : p)), same)

  useEffect(() => {
    if (!dirty) return
    const stay = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', stay)
    return () => window.removeEventListener('beforeunload', stay)
  }, [dirty])
  // once there is something on it, the desk comes up to fill the screen
  const laid = pages.length > 0
  useEffect(() => { if (laid) bench.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }, [laid, open])
  useEffect(() => { const u = urlsOf.current; return () => u.forEach((x) => URL.revokeObjectURL(x)) }, [])

  const keep = (a: Asset) => { const id = newId(), url = URL.createObjectURL(new Blob([a.bytes as BlobPart], { type: a.type })); urlsOf.current.push(url); setAssets((s) => ({ ...s, [id]: { ...a, url } })); return id }

  const add = async (list: File[]) => {
    const fit = list.filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name) || f.type.startsWith('image/'))
    if (!fit.length) { setNote({ text: 'That isn’t a PDF or a picture.', bad: true }); return }
    const wrong: string[] = []
    for (const f of fit) {
      setBusy(`Opening ${f.name}`)
      try {
        if (f.type.startsWith('image/')) {
          const i = await openImage(f), k = Math.min(1, 842 / Math.max(i.w, i.h)), w = i.w * k, t = i.h * k
          const p: Page = { ...blank([0, 0, w, t]), marks: [{ id: newId(), kind: 'image', asset: keep(i), x: 0, y: 0, w, h: t, rot: 0 }] }
          setPages((ps) => [...ps, p])
        } else {
          const o = await openPdf(f.name, new Uint8Array(await f.arrayBuffer()), (again) => new Promise((done) => setAsking({ name: f.name, wrong: again, done })))
          setAsking(null)
          if (o) { setDocs((s) => ({ ...s, [o.id]: o })); setPages((ps) => [...ps, ...o.pages]) }
        }
      } catch { setAsking(null); wrong.push(f.name) }
    }
    setBusy(null)
    if (wrong.length) setNote({ text: `${wrong.join(', ')} couldn’t be opened. It may be damaged.`, bad: true }); else sound.note(2)
  }
  const sample = async () => {
    setBusy('Opening my résumé')
    try { const r = await fetch('/Stephen_Tee_Resume.pdf'); if (!r.ok) throw new Error(); await add([new File([await r.blob()], 'Stephen_Tee_Resume.pdf', { type: 'application/pdf' })]) } catch { setBusy(null); setNote({ text: 'My résumé couldn’t be loaded just now.', bad: true }) }
  }

  const save = async (only?: Page[]) => {
    const list = only ?? pages, was = desk
    setBusy('Saving')
    try {
      const bytes = await write({ pages: list, forms: desk.forms }, Object.fromEntries(Object.values(docs).map((d) => [d.id, d.source])), assets, pictureOf)
      const first = Object.values(docs)[0]?.name.replace(/\.pdf$/i, '') ?? 'document', url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' })), a = document.createElement('a')
      a.href = url; a.download = `${first}${only ? '-pages' : '-edited'}.pdf`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60_000)
      if (!only) setSaved(was)
      setNote({ text: `Saved ${a.download}: ${many(list.length)}, ${size(bytes.length)}.` }); sound.note(4, 'load')
    } catch (e) { setNote({ text: e instanceof Say ? e.message : 'That couldn’t be saved. Nothing on the desk has changed.', bad: true }) }
    setBusy(null)
  }

  // the middle of the part of the page on the screen, for what is placed rather than drawn
  const put = (m: Mark) => { if (!page) return; setMarks(page.id, (ms) => [...ms, m]); setPicked(m.id); setTool('move'); sound.note(3) }
  const middle = (w: number, t: number) => { const [W, H] = sizeOf(page!), b = bench.current?.querySelector('[data-page]')?.getBoundingClientRect(), k = b ? H / b.height : 1
    const y = b ? ((Math.max(b.top, 200) + Math.min(b.bottom, window.innerHeight)) / 2 - b.top) * k : H / 2
    return { x: (W - w) / 2, y: Math.max(0, Math.min(H - t, y - t / 2)), w, h: t, rot: 0 as const } }
  const sign = (s: Signature) => { setSignature(s); setSigning(false); const w = Math.min(150, 60 * s.ratio); put({ id: newId(), kind: 'ink', ...middle(w, w / s.ratio), lines: s.lines, width: 1.4, color: '#1b2740' }) }
  const place = async (f: File) => {
    try { const i = await openImage(f), k = Math.min(1, 220 / Math.max(i.w, i.h)); setSigning(false); put({ id: newId(), kind: 'image', asset: keep(i), ...middle(i.w * k, i.h * k) }) } catch { setNote({ text: 'That picture couldn’t be opened.', bad: true }) }
  }
  const cut = (ids: string[]) => { setPages((ps) => ps.filter((p) => !ids.includes(p.id))); setChosen(new Set()); if (open && ids.includes(open)) setOpen(null) }
  const restyle = (s: Partial<Style>) => {
    setStyle((v) => ({ ...v, ...s }))
    if (pick?.kind === 'text') setMarks(page!.id, (ms) => ms.map((m) => (m.id === pick.id && m.kind === 'text' ? fitted({ ...m, ...s }) : m)))
    else if (pick?.kind === 'ink' && s.color) setMarks(page!.id, (ms) => ms.map((m) => (m.id === pick.id ? { ...m, color: s.color! } : m)))
  }
  const goTo = (i: number) => { setPicked(null); setOpen(pages[i].id) }

  useEffect(() => {
    if (!pages.length) return
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.('input:not([type=checkbox]), textarea, select, [role=dialog]')) return
      const cmd = e.metaKey || e.ctrlKey, k = e.key.toLowerCase()
      if (cmd && k === 'z') { e.preventDefault(); (e.shiftKey ? redo : undo)() } else if (cmd && k === 'y') { e.preventDefault(); redo() }
      else if (!page || cmd || e.altKey) return
      else if (e.key === 'Escape') { if (tool !== 'move') setTool('move'); else if (picked) setPicked(null); else setOpen(null) }
      else if (pick && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); setMarks(page.id, (ms) => ms.filter((m) => m.id !== pick.id)); setPicked(null) }
      else if (pick && e.key.startsWith('Arrow')) {
        e.preventDefault(); const d = e.shiftKey ? 10 : 1, dx = e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0, dy = e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0
        setMarks(page.id, (ms) => ms.map((m) => (m.id === pick.id ? { ...m, x: m.x + dx, y: m.y + dy } : m)), e.repeat)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  const drop = {
    onDragOver: (e: React.DragEvent) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true) } },
    onDragLeave: (e: React.DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false) },
    onDrop: (e: React.DragEvent) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); setOver(false); void add([...e.dataTransfer.files]) },
  }
  const inputs = (
    <>
      <input ref={files} type="file" hidden multiple accept="application/pdf,.pdf,image/*" onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void add(f) }} />
      <input ref={picture} type="file" hidden accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void place(f) }} />
      {asking && (
        <form className={styles.lock} role="dialog" aria-label="Password" onSubmit={(e) => { e.preventDefault(); asking.done(String(new FormData(e.currentTarget).get('p'))) }}>
          <label htmlFor="pdf-pass">{asking.wrong ? 'That wasn’t it. Try again:' : `${asking.name} needs its password.`}</label>
          <input key={String(asking.wrong)} id="pdf-pass" name="p" type="password" autoFocus autoComplete="off" />
          <div><button type="button" onClick={() => asking.done(null)}>Cancel</button><button type="submit" data-main="">Open</button></div>
        </form>
      )}
    </>
  )
  const say = <p className={styles.note} role="status" data-bad={note?.bad || undefined}>{busy ? `${busy}…` : note?.text}</p>

  if (!pages.length) return (
    <div className={styles.start} data-over={over || undefined} {...drop}>
      {inputs}
      <svg viewBox="0 0 120 90" aria-hidden="true"><path d="M28 20h38l14 14v46H28z M66 20v14h14" /><path d="M42 12h38l14 14v46H80" data-back="" /><path d="M38 46h32M38 55h32M38 64h20" data-thin="" /></svg>
      <h2>Drop a PDF here</h2>
      <p>Or several, or pictures. They stay on your device: nothing is uploaded.</p>
      <div><button type="button" data-main="" onClick={() => files.current?.click()}>Choose files</button><button type="button" onClick={() => setPages(() => [blank()])}>Start with a blank page</button></div>
      <button type="button" className={styles.link} onClick={() => void sample()}>or try it on my résumé</button>
      {say}
    </div>
  )

  const typed = pick?.kind === 'text' ? pick : style, inked = tool === 'draw' || pick?.kind === 'ink', styled = tool === 'text' || pick?.kind === 'text' || inked
  const hint = TOOLS.find((t) => t[0] === tool)![3]
  return (
    <div ref={bench} className={styles.desk} data-over={over || undefined} {...drop}>
      {inputs}
      <div className={styles.bars}>
        <div className={styles.bar}>
          <div className={styles.seg} role="group" aria-label="View">
            <button type="button" aria-pressed={!page} onClick={() => { setOpen(null); setPicked(null) }}>All pages</button>
            <button type="button" aria-pressed={!!page} onClick={() => { if (!page) goTo(0) }}>Edit</button>
          </div>
          <button type="button" onClick={() => files.current?.click()}>Add files</button>
          <button type="button" aria-label="Undo" title="Undo" disabled={!h.past.length} onClick={undo}><Icon d="M5.5 3L2.5 6l3 3M3 6h6a4 4 0 0 1 0 8H6.5" /></button>
          <button type="button" aria-label="Redo" title="Redo" disabled={!h.future.length} onClick={redo}><Icon d="M10.5 3l3 3-3 3M13 6H7a4 4 0 0 0 0 8h2.5" /></button>
          {say}
          <button type="button" data-main="" disabled={!!busy} onClick={() => void save()}>Save PDF</button>
        </div>
        {page ? (
          <>
            <div className={styles.bar} role="toolbar" aria-label="Tools">
              {TOOLS.map(([id, name, d]) => <button key={id} type="button" aria-pressed={tool === id} onClick={() => { setTool(id); setPicked(null) }}><Icon d={d} />{name}</button>)}
              <button type="button" onClick={() => (signature ? sign(signature) : setSigning(true))}><Icon d="M2 11c3 0 3-7 5-7s-2 8 0 8 2-4 3.5-4S11 11 14 10.5" />Sign</button>
              {signature && <button type="button" className={styles.link} onClick={() => setSigning(true)}>new signature</button>}
              <button type="button" onClick={() => picture.current?.click()}><Icon d="M2.5 3.5h11v9h-11zM3 11l3-3.5 2.5 2.5 2-2 2.5 3" />Picture</button>
            </div>
            <div className={styles.bar} data-style="">
              {styled ? (
                <>
                  {!inked && <><button type="button" aria-label="Smaller" onClick={() => restyle({ size: Math.max(4, typed.size - 1) })}>−</button><span>{typed.size} pt</span><button type="button" aria-label="Larger" onClick={() => restyle({ size: Math.min(200, typed.size + 1) })}>+</button>
                    <button type="button" aria-label="Bold" aria-pressed={typed.bold} onClick={() => restyle({ bold: !typed.bold })}><b>B</b></button>
                    <select aria-label="Font" value={typed.face} onChange={(e) => restyle({ face: e.target.value as Face })}><option value="sans">Helvetica</option><option value="serif">Times</option><option value="mono">Courier</option></select></>}
                  {INKS.map(([c, name]) => <button key={c} type="button" className={styles.dot} aria-label={name} aria-pressed={(pick?.kind === 'text' || pick?.kind === 'ink' ? pick.color : style.color) === c} style={{ '--c': c } as React.CSSProperties} onClick={() => restyle({ color: c })} />)}
                </>
              ) : <span>{hint}</span>}
              {pick && <button type="button" onClick={() => { setMarks(page.id, (ms) => ms.filter((m) => m.id !== pick.id)); setPicked(null) }}>Delete</button>}
              <span className={styles.gap} />
              <button type="button" aria-label="Turn the page" title="Turn the page" onClick={() => setPages((ps) => ps.map((p) => (p.id === page.id ? quarter(p) : p)))}><Icon d="M12.5 4.5A5.5 5.5 0 1 0 13.5 8M12.8 1.6v3.2H9.6" /></button>
              <button type="button" aria-label="Zoom out" disabled={zoom <= 0.5} onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}>−</button><span>{Math.round(zoom * 100)}%</span><button type="button" aria-label="Zoom in" disabled={zoom >= 3} onClick={() => setZoom((z) => Math.min(3, z + 0.25))}>+</button>
              <button type="button" aria-label="Previous page" disabled={!at} onClick={() => goTo(at - 1)}>←</button><span>{at + 1} of {pages.length}</span><button type="button" aria-label="Next page" disabled={at === pages.length - 1} onClick={() => goTo(at + 1)}>→</button>
            </div>
          </>
        ) : (
          <div className={styles.bar} data-style="">
            {chosen.size ? (
              <>
                <span>{many(chosen.size)} picked</span>
                <button type="button" onClick={() => setPages((ps) => ps.map((p) => (chosen.has(p.id) ? quarter(p) : p)))}>Turn</button>
                <button type="button" onClick={() => cut([...chosen])}>Delete</button>
                <button type="button" disabled={!!busy} onClick={() => void save(pages.filter((p) => chosen.has(p.id)))}>Save as their own PDF</button>
                <button type="button" className={styles.link} onClick={() => setChosen(new Set())}>clear</button>
              </>
            ) : <span>Press a page to edit it, drag to reorder, or tick pages to turn, delete or split them out.</span>}
            <span className={styles.gap} />
            <button type="button" onClick={() => setPages((ps) => [...ps, blank(ps[ps.length - 1]?.box)])}>Add a blank page</button>
          </div>
        )}
        {signing && page && <SignPad onPlace={sign} onPicture={() => picture.current?.click()} onClose={() => setSigning(false)} />}
      </div>
      {page ? (
        <Editor key={page.id} page={page} pdf={page.doc ? pdfs[page.doc] : null} urls={urls} tool={tool} onTool={setTool} style={style} zoom={zoom} picked={picked} onPick={setPicked}
          onChange={(m, o) => setMarks(page.id, () => m, o?.same)} values={(page.doc && desk.forms[page.doc]) || {}}
          onValue={(name, v) => { const d = page.doc!; commit((s) => ({ ...s, forms: { ...s.forms, [d]: { ...s.forms[d], [name]: v } } }), h.now.forms[d]?.[name] !== undefined && typeof v === 'string') }} />
      ) : (
        <Grid pages={pages} pdfs={pdfs} forms={desk.forms} urls={urls} chosen={chosen} onOpen={(id) => { setPicked(null); setTool('move'); setOpen(id); sound.note(1) }}
          onChoose={(id) => setChosen((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n })}
          onMove={(ids, to) => { sound.note(to); setPages((ps) => { const rest = ps.filter((p, i) => i < to && !ids.includes(p.id)), after = ps.filter((p, i) => i >= to && !ids.includes(p.id)); return [...rest, ...ps.filter((p) => ids.includes(p.id)), ...after] }) }}
          onTurn={(ids) => setPages((ps) => ps.map((p) => (ids.includes(p.id) ? quarter(p) : p)))} onCut={cut}
          onCopy={(id) => setPages((ps) => ps.flatMap((p) => (p.id === id ? [p, { ...p, id: newId(), marks: p.marks.map((m) => ({ ...m, id: newId() })) }] : [p])))} />
      )}
    </div>
  )
}
