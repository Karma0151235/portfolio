import { mkdirSync, rmSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { pathBetween, type CursorPoint } from '../src/timeline'

export const FPS = 30
const STEP = 1000 / FPS

/**
 * One scene being shot: every frame advances the page's (paused) clock by a 30th of a second and is saved as a
 * JPEG; the cursor's moves are recorded so the film can draw it (a headless screenshot has no cursor).
 */
export class Shot {
  n = 0
  track: CursorPoint[] = []
  private at: [number, number] | null = null
  private down = false

  constructor(readonly page: Page, readonly id: string, private dir: string) {
    rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true })
  }

  /** advance one frame and save it */
  async frame() {
    await this.page.clock.runFor(STEP)
    this.n++
    await this.page.screenshot({ path: `${this.dir}/${String(this.n).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 90 })
    if (this.at) this.track.push({ f: this.n - 1, x: this.at[0], y: this.at[1], ...(this.down ? { down: true } : {}) })
  }

  async hold(frames: number) { for (let i = 0; i < frames; i++) await this.frame() }

  /** run the page on without saving frames (loading, settling) */
  async settle(ms: number) { await this.page.clock.runFor(ms) }

  /** put the cursor on screen without moving it there */
  place(x: number, y: number) { this.at = [x, y] }

  /** glide the cursor to a point (or a moving target, re-read every frame) */
  async moveTo(to: [number, number] | (() => Promise<[number, number]>), frames: number) {
    const from = this.at ?? [960, 1100]
    const fixed = Array.isArray(to) ? pathBetween(from, to, frames) : null
    for (let i = 0; i < frames; i++) {
      let p: [number, number]
      if (fixed) p = fixed[i]
      else {
        const t = await (to as () => Promise<[number, number]>)(), k = pathBetween([0, 0], [1, 0], frames)[i][0]
        p = [from[0] + (t[0] - from[0]) * k, from[1] + (t[1] - from[1]) * k]
      }
      this.at = p
      await this.page.mouse.move(p[0], p[1])
      await this.frame()
    }
  }

  async click() {
    this.down = true; await this.page.mouse.down(); await this.hold(3)
    await this.page.mouse.up(); this.down = false; await this.hold(1)
  }

  /** press, glide to a point and let go (turning the model) */
  async drag(to: [number, number], frames: number) {
    this.down = true; await this.page.mouse.down(); await this.hold(2)
    await this.moveTo(to, frames)
    await this.page.mouse.up(); this.down = false; await this.hold(1)
  }

  /** a key or chord, e.g. Enter or Meta+k */
  async press(key: string) { await this.page.keyboard.press(key); await this.hold(1) }

  /** scroll the window to y, eased, over some frames */
  async scrollTo(y: number, frames: number) {
    const y0 = await this.page.evaluate(() => window.scrollY)
    for (const [v] of pathBetween([y0, 0], [y, 0], frames)) {
      await this.page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), v)
      await this.frame()
    }
  }

  /** type into the focused field, a character every other frame */
  async type(text: string) {
    for (const ch of text) { await this.page.keyboard.type(ch); await this.hold(2) }
  }

  /** the middle of an element, in page pixels */
  async centre(selector: string): Promise<[number, number]> {
    const b = await this.page.locator(selector).first().boundingBox()
    if (!b) throw new Error(`${this.id}: nothing on screen for ${selector}`)
    return [b.x + b.width / 2, b.y + b.height / 2]
  }
}
