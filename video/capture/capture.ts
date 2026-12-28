/**
 * Films the tour's shots from the real site: `pnpm capture [baseUrl] [shotId…] [--draft]`.
 * Run against a production build (`pnpm build && pnpm start -p 4318` in the site). The browser is muted, and every
 * request that would ring Stephen's phone, sign the book or record a visit is answered here and never reaches the
 * server. `--draft` saves one small frame in 15, for a quick look. Three shots are filmed at a time.
 */
import { chromium } from '@playwright/test'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { VIEW } from '../src/edit'
import { launchOptions } from './browser'
import { SCENES, type SceneDef } from './scenes'
import { Shot } from './shot'

const argv = process.argv.slice(2)
const base = argv.find((a) => a.startsWith('http')) ?? 'http://localhost:4318'
const draft = argv.includes('--draft')
const only = argv.filter((a) => !a.startsWith('http') && !a.startsWith('--'))
const unknown = only.filter((id) => !SCENES.some((s) => s.id === id))
if (unknown.length) throw new Error(`no such shot: ${unknown.join(', ')}`)
const OUT = new URL(draft ? '../out/draft/' : '../public/frames/', import.meta.url).pathname
mkdirSync(OUT, { recursive: true })

type Filmed = { cursor: Shot['track']; marks: Shot['marks'] }
const manifestPath = `${OUT}manifest.json`
const manifest: Record<string, Filmed> = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {}
let kept = 0

const save = () => {
  for (const id of Object.keys(manifest)) if (!SCENES.some((s) => s.id === id)) delete manifest[id]
  writeFileSync(manifestPath, JSON.stringify(manifest))
}

async function film(def: SceneDef) {
  const browser = await chromium.launch(launchOptions())
  try {
    const ctx = await browser.newContext({ viewport: { width: VIEW.w, height: VIEW.h }, deviceScaleFactor: draft ? 0.75 : def.density })
    await ctx.route('**/api/**', (r) => {
      kept++
      return r.request().method() === 'GET' ? r.fulfill({ json: { visits: [], total: 0, today: 0 } }) : r.fulfill({ status: 204 })
    })
    // a visitor who has been greeted and has seen the tour: no welcome card, no rings on the Tour button
    await ctx.addInitScript(() => { try { localStorage.setItem('pf.tour', '1') } catch {} })
    const page = await ctx.newPage()
    page.on('pageerror', (e) => console.error(`${def.id}: page error`, e.message))
    await page.clock.install({ time: new Date(def.time.getTime() - 1000) })
    await page.clock.pauseAt(def.time)
    await page.goto(base + def.path, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    const shot = new Shot(page, def.id, `${OUT}${def.id}`, def.frames, draft ? 15 : 1)
    if (def.warmup) await shot.settle(def.warmup)
    const t = Date.now()
    await def.shoot(shot)
    if (shot.n !== def.frames) throw new Error(`${def.id}: filmed ${shot.n} of ${def.frames} frames`)
    manifest[def.id] = { cursor: shot.track, marks: shot.marks }
    save() // shot by shot, so one that fails never loses the others
    console.log(`${def.id}: ${shot.n} frames, ${Math.round((Date.now() - t) / shot.n)} ms each`)
  } finally { await browser.close() }
}

// longest first, so the three finish together
const queue = SCENES.filter((s) => !only.length || only.includes(s.id)).sort((a, b) => b.frames - a.frames)
await Promise.all([0, 1, 2].map(async () => { for (let d = queue.shift(); d; d = queue.shift()) await film(d) }))

console.log(`answered here, never sent: ${kept} requests`)
