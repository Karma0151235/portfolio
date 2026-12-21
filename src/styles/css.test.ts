import { readdirSync, readFileSync } from 'node:fs'

const sheets = (readdirSync('src', { recursive: true }) as string[]).filter((f) => f.endsWith('.css')).map((f) => `src/${f}`)

describe('stylesheets', () => {
  it.each(sheets)('%s has balanced braces', (f: string) => {
    const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    let depth = 0
    for (const ch of css) { if (ch === '{') depth++; else if (ch === '}') depth--; expect(depth).toBeGreaterThanOrEqual(0) }
    expect(depth).toBe(0)
  })
  // the whole site draws squircle corners where the browser can (globals.css); a circle or a capsule then turns into a
  // rounded square in Chrome only, unless it says corner-shape: round, so every one must
  it.each(sheets)('%s: every circle and capsule keeps round corners in browsers that draw squircles', (f: string) => {
    const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    for (const [, body] of css.matchAll(/\{([^{}]*)\}/g)) {
      if (/border-radius:\s*(50%|9{3,}px)/.test(body)) expect(body, body.trim().slice(0, 120)).toMatch(/corner-shape:\s*round/)
    }
  })
})
