import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

/** every stylesheet the site ships */
function sheets(dir = 'src'): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? sheets(p) : p.endsWith('.css') ? [p] : []
  })
}
/** a stylesheet without its @media print blocks (print stays light on purpose) */
function screen(css: string) {
  let out = '', i = 0
  for (;;) {
    const at = css.indexOf('@media print', i)
    if (at < 0) return out + css.slice(i)
    out += css.slice(i, at)
    let depth = 0, j = css.indexOf('{', at)
    for (; j < css.length; j++) { if (css[j] === '{') depth++; else if (css[j] === '}' && --depth === 0) break }
    i = j + 1
  }
}

// light-only literals: the ink blue, the navy text and shadow, and white surfaces. Each must come from a variable
// so it follows the theme.
const LIGHT = [/rgba?\(\s*31\s*,\s*63\s*,\s*191/i, /rgba?\(\s*(14\s*,\s*26\s*,\s*51|27\s*,\s*39\s*,\s*64)/i, /#1f3fbf\b/i, /#1b2740\b/i, /#fff(fff)?\b/i, /(^|[^-\w])white(?![-\w])/i, /rgba?\(\s*255\s*,\s*255\s*,\s*255/i]

describe('colours follow the theme', () => {
  it('no stylesheet hard-codes a light-only colour outside print', () => {
    const found: string[] = []
    for (const f of sheets()) {
      if (f.endsWith('globals.css')) continue // where the variables themselves are defined
      screen(readFileSync(f, 'utf8')).split('\n').forEach((line, n) => {
        if (LIGHT.some((re) => re.test(line))) found.push(`${f}:${n + 1}  ${line.trim().slice(0, 90)}`)
      })
    }
    expect(found).toEqual([])
  })
  it('dark mode is for the screen only: printing from dark still gives dark ink on white paper', () => {
    const css = readFileSync('src/app/globals.css', 'utf8')
    const at = css.indexOf("[data-theme='dark'] {")
    expect(at).toBeGreaterThan(-1)
    const before = css.slice(0, at), open = before.lastIndexOf('@media screen')
    expect(open, 'the dark variables sit inside @media screen').toBeGreaterThan(-1)
    expect(before.slice(open).split('{').length - before.slice(open).split('}').length, 'still inside that block').toBeGreaterThan(0)
  })
})
