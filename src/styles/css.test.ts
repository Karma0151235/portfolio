import { readdirSync, readFileSync } from 'node:fs'

const sheets = (readdirSync('src', { recursive: true }) as string[]).filter((f) => f.endsWith('.css')).map((f) => `src/${f}`)

describe('stylesheets', () => {
  it.each(sheets)('%s has balanced braces', (f: string) => {
    const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    let depth = 0
    for (const ch of css) { if (ch === '{') depth++; else if (ch === '}') depth--; expect(depth).toBeGreaterThanOrEqual(0) }
    expect(depth).toBe(0)
  })
})
