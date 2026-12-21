/**
 * Shoots the tour film's scenes from the real site: `pnpm capture [baseUrl] [sceneId…]`.
 * Run against a production build (`pnpm build && pnpm start -p 4318` in the site). The browser is muted, and every
 * request that would ring Stephen's phone or record a visit is answered here instead of reaching the server.
 */
import { chromium } from '@playwright/test'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { SCENES } from './scenes'
import { Shot } from './shot'

const base = process.argv[2]?.startsWith('http') ? process.argv[2] : 'http://localhost:4318'
const only = process.argv.slice(2).filter((a) => !a.startsWith('http'))
const OUT = new URL('../public/frames/', import.meta.url).pathname
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({
  channel: 'chrome',
  // muted always; the GPU draws the model (software GL is ~40x slower)
  args: ['--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
})

let intercepted = 0
const manifestPath = `${OUT}manifest.json`
const manifest: { scenes: { id: string; frames: number; cursor: Shot['track'] }[] } =
  existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : { scenes: [] }

for (const def of SCENES) {
  if (only.length && !only.includes(def.id)) continue
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, reducedMotion: def.reducedMotion ? 'reduce' : 'no-preference' })
  // nothing the film does may notify the phone, sign the book or count as a visit
  await ctx.route('**/api/bell**', (r) => { intercepted++; return r.fulfill({ json: { sent: true } }) })
  await ctx.route('**/api/book**', (r) => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204 }))
  await ctx.route('**/api/visits**', (r) => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204 }))
  const page = await ctx.newPage()
  page.on('pageerror', (e) => console.error(`${def.id}: page error`, e.message))
  if (def.dark) await ctx.addInitScript(() => { try { localStorage.setItem('pf.theme', 'dark') } catch {} })
  await page.clock.install({ time: new Date(def.time.getTime() - 1000) })
  await page.clock.pauseAt(def.time)
  await page.goto(base + def.path, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  if (def.warmup) await page.clock.runFor(def.warmup)
  const shot = new Shot(page, def.id, `${OUT}${def.id}`)
  await def.shoot(shot)
  console.log(`${def.id}: ${shot.n} frames`)
  manifest.scenes = manifest.scenes.filter((s) => s.id !== def.id)
  manifest.scenes.push({ id: def.id, frames: shot.n, cursor: shot.track })
  await ctx.close()
}

// keep the film's order, whatever was re-shot, and only the scenes the film still has
manifest.scenes = manifest.scenes.filter((s) => SCENES.some((d) => d.id === s.id))
manifest.scenes.sort((a, b) => SCENES.findIndex((s) => s.id === a.id) - SCENES.findIndex((s) => s.id === b.id))
writeFileSync(manifestPath, JSON.stringify(manifest))
console.log(`bell intercepted: ${intercepted}`)
await browser.close()
