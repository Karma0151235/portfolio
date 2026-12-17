import type { Block, Line } from './parse'

const text = (l: Line) => l.map((r) => r.text).join('')

/**
 * The résumé as plain text, from the same parsed source as the page and the PDF. It is for screening tools and
 * AI assistants that read text rather than look at a page, so it keeps only words: headings, entries, bullets.
 */
export function resumeText(blocks: Block[], url: string): string {
  const out: string[] = []
  for (const b of blocks) {
    if (b.kind === 'header') {
      out.push(b.name.toUpperCase(), b.items.map((i) => (i.href && !i.href.startsWith('mailto:') ? `${i.text}: ${i.href}` : i.text)).join(' | '), `Portfolio: ${url}`)
    } else if (b.kind === 'section') {
      out.push('', b.title.toUpperCase(), '-'.repeat(b.title.length))
    } else if (b.kind === 'entry') {
      out.push('', `${text(b.title).replace(/\.$/, '')} | ${b.when}`)
      for (const bullet of b.bullets) out.push(`- ${text(bullet)}`)
    } else if (b.kind === 'text') {
      out.push('', ...b.lines.map(text))
    }
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'
}
