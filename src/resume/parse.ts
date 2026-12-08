/**
 * Reads the résumé's own LaTeX (the RenderCV-style macros it uses: header, section, twocolentry, onecolentry,
 * highlights) into blocks the page can set in type. Every block keeps the exact source lines it came from,
 * so the page can show either face of the same sheet. Nothing is retyped: the .tex is the single source.
 */

export type Run = { text: string; bold?: boolean }
export type Line = Run[]
export type Block = { src: string } & (
  | { kind: 'preamble'; lines: number }
  | { kind: 'header'; name: string; items: { text: string; href?: string }[] }
  | { kind: 'section'; title: string }
  | { kind: 'entry'; title: Line; when: string; bullets: Line[] }
  | { kind: 'text'; lines: Line[] }
)

/** inline TeX → runs: \textbf{}, escaped specials, dashes; spacing commands vanish */
export function inline(tex: string): Line {
  const s = tex
    .replace(/\\vspace\{[^}]*\}/g, '')
    .replace(/\\(?:unskip|ignorespaces|normalsize|selectfont)\b/g, '')
    .replace(/\\([&%$#_])/g, '$1')
    .replace(/---/g, '—').replace(/--/g, '–')
    .replace(/\s+/g, ' ')
    .trim()
  const out: Run[] = []
  const re = /\\textbf\{([^{}]*)\}/g
  let at = 0
  for (let m; (m = re.exec(s)); at = m.index + m[0].length) {
    if (m.index > at) out.push({ text: s.slice(at, m.index) })
    out.push({ text: m[1], bold: true })
  }
  if (at < s.length) out.push({ text: s.slice(at) })
  return out.filter((r) => r.text)
}

const arg = (line: string, cmd: string) => line.match(new RegExp(`\\\\${cmd}\\{([^}]*)\\}`))?.[1]

export function parseResume(tex: string): Block[] {
  const all = tex.replace(/\r\n/g, '\n').split('\n')
  const start = all.findIndex((l) => l.includes('\\begin{document}'))
  const blocks: Block[] = [{ kind: 'preamble', lines: start + 1, src: all.slice(0, start + 1).join('\n') }]
  const body = all.slice(start + 1)
  let i = 0
  const take = (from: number) => body.slice(from, i).join('\n')
  /** stray lines (spacing, comments, blanks, macro setup) ride with the block before them */
  const trail = (line: string) => { const b = blocks[blocks.length - 1]; b.src += '\n' + line }

  while (i < body.length) {
    const line = body[i], t = line.trim()
    const from = i
    if (t.startsWith('\\begin{header}')) {
      let name = ''
      const items: { text: string; href?: string }[] = []
      for (i++; i < body.length && !body[i].includes('\\end{header}'); i++) {
        const l = body[i]
        const n = l.match(/\\selectfont\s+(.+)$/)
        if (n) name = n[1].trim()
        const box = l.match(/\\mbox\{(.*)\}%?\s*$/)
        if (box) {
          const link = box[1].match(/\\hrefWithoutArrow\{([^}]*)\}\{([^}]*)\}/)
          items.push(link ? { href: link[1], text: link[2] } : { text: box[1] })
        }
      }
      i++
      blocks.push({ kind: 'header', name, items, src: take(from) })
    } else if (t.startsWith('\\section{')) {
      i++
      blocks.push({ kind: 'section', title: inline(arg(t, 'section') ?? '').map((r) => r.text).join(''), src: take(from) })
    } else if (t.startsWith('\\begin{twocolentry}')) {
      // \begin{twocolentry}{ <when> } <title> \end{twocolentry}, then optionally a onecolentry of highlights
      let chunk = ''
      for (; i < body.length; i++) { chunk += body[i] + '\n'; if (body[i].includes('\\end{twocolentry}')) { i++; break } }
      const m = chunk.match(/\\begin\{twocolentry\}\{([\s\S]*?)\}([\s\S]*?)\\end\{twocolentry\}/)
      const bullets: Line[] = []
      let j = i
      while (j < body.length && !body[j].trim()) j++
      if (body[j]?.trim().startsWith('\\begin{onecolentry}') && body.slice(j, j + 3).some((l) => l.includes('\\begin{highlights}'))) {
        for (i = j; i < body.length; i++) {
          const it = body[i].match(/\\item\s+(.*)$/)
          if (it) bullets.push(inline(it[1]))
          if (body[i].includes('\\end{onecolentry}')) { i++; break }
        }
      }
      blocks.push({ kind: 'entry', when: inline(m?.[1] ?? '').map((r) => r.text).join(''), title: inline(m?.[2] ?? ''), bullets, src: take(from) })
    } else if (t.startsWith('\\begin{onecolentry}')) {
      const lines: Line[] = []
      for (i++; i < body.length && !body[i].includes('\\end{onecolentry}'); i++) {
        const l = inline(body[i].replace(/\\\\/g, ''))
        if (l.length) lines.push(l)
      }
      i++
      blocks.push({ kind: 'text', lines, src: take(from) })
    } else {
      trail(line)
      i++
    }
  }
  return blocks
}
