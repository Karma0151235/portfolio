// Prints /drawings to public/stephen-tee-drawing-set.pdf: the page and the PDF are the same markup.
// Run after a build: `pnpm build && pnpm drawings`. Starts its own server on a spare port, muted.
import { spawn } from 'node:child_process'
import { chromium } from '@playwright/test'

const PORT = 4327
const server = spawn('pnpm', ['start', '-p', String(PORT)], { stdio: 'ignore' })
try {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`http://localhost:${PORT}/drawings`)).ok) break } catch {}
    await new Promise((r) => setTimeout(r, 500))
  }
  const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] }) // the installed Chrome, as the tests use
  const page = await browser.newPage()
  await page.goto(`http://localhost:${PORT}/drawings`, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.pdf({ path: 'public/stephen-tee-drawing-set.pdf', preferCSSPageSize: true, printBackground: true })
  await browser.close()
  console.log('wrote public/stephen-tee-drawing-set.pdf')
} finally {
  server.kill()
}
