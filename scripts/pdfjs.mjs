// The PDF reader's worker, and the fonts and character maps it looks up, served from this site (the content policy allows
// no other). Copied from the installed package before each build, so they always match its version.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
const from = 'node_modules/pdfjs-dist', to = 'public/pdfjs', { version } = JSON.parse(readFileSync(`${from}/package.json`, 'utf8'))
if (!existsSync(`${to}/VERSION`) || readFileSync(`${to}/VERSION`, 'utf8') !== version) {
  rmSync(to, { recursive: true, force: true }); mkdirSync(to, { recursive: true })
  cpSync(`${from}/legacy/build/pdf.worker.min.mjs`, `${to}/pdf.worker.min.mjs`)
  for (const d of ['cmaps', 'standard_fonts', 'iccs', 'wasm']) cpSync(`${from}/${d}`, `${to}/${d}`, { recursive: true, filter: (f) => !/quickjs/i.test(f) })
  cpSync(`${from}/LICENSE`, `${to}/LICENSE`)
  writeFileSync(`${to}/VERSION`, version)
}
