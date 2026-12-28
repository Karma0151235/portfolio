// Rewrites the logo outlines in src/logos/data.ts in SVG's shortest form: steps relative to the last point instead of
// full coordinates. The shapes are the same to the last digit (every path is read back and compared before writing);
// only the page weight changes. Safe to run again, e.g. after adding a logo: `node scripts/compact-logos.mjs`.
import { readFileSync, writeFileSync } from 'node:fs'

const FILE = new URL('../src/logos/data.ts', import.meta.url)
const ARGS = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, Z: 0 }

/** a path as absolute points in whole tenths, so nothing is lost to rounding; h and v become l */
function read(d) {
  const t = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)/g) ?? [], out = []
  let i = 0, x = 0, y = 0, sx = 0, sy = 0, cmd = ''
  while (i < t.length) {
    if (/[a-zA-Z]/.test(t[i])) cmd = t[i++]; else if (cmd === 'M') cmd = 'L'; else if (cmd === 'm') cmd = 'l'
    const C = cmd.toUpperCase(), rel = cmd !== C
    if (!(C in ARGS)) throw new Error(`path command ${cmd} is not handled`)
    const a = t.slice(i, i += ARGS[C]).map((n) => { const v = Number(n) * 10; if (!(Math.abs(v - Math.round(v)) < 1e-6)) throw new Error(`more than one decimal: ${n}`); return Math.round(v) })
    if (C === 'Z') { out.push(['Z']); x = sx; y = sy; continue }
    const p = C === 'H' ? [rel ? x + a[0] : a[0], y] : C === 'V' ? [x, rel ? y + a[0] : a[0]] : a.map((n, k) => (rel ? n + (k % 2 ? y : x) : n))
    out.push([C === 'H' || C === 'V' ? 'L' : C, ...p])
    ;[x, y] = p.slice(-2)
    if (C === 'M') { sx = x; sy = y }
  }
  return out
}

function write(segs) {
  let s = '', last = '', x = 0, y = 0, sx = 0, sy = 0
  for (const [C, ...p] of segs) {
    if (C === 'Z') { s += 'z'; last = 'z'; x = sx; y = sy; continue }
    let a = p.map((n, k) => n - (k % 2 ? y : x)), c = C.toLowerCase()
    if (C === 'L' && a[1] === 0) { c = 'h'; a = [a[0]] } else if (C === 'L' && a[0] === 0) { c = 'v'; a = [a[1]] }
    const implied = c === last || (c === 'l' && last === 'm')
    let prev = implied ? '0' : ''
    if (!implied) s += c
    for (const n of a) {
      const v = String(n / 10).replace(/^(-?)0\./, '$1.')
      s += (prev && !v.startsWith('-') && !(v.startsWith('.') && /\./.test(prev)) ? ' ' : '') + v
      prev = v
    }
    last = c
    ;[x, y] = p.slice(-2)
    if (C === 'M') { sx = x; sy = y }
  }
  return s
}

const src = readFileSync(FILE, 'utf8')
const out = src.replace(/"([Mm]-?[\d.][^"]*)"/g, (_, d) => {
  const a = read(d), c = write(a)
  if (JSON.stringify(read(c)) !== JSON.stringify(a)) throw new Error(`does not read back the same: ${d.slice(0, 60)}`)
  return JSON.stringify(c)
})
writeFileSync(FILE, out)
console.log(`${src.length} → ${out.length} bytes`)
