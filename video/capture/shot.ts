import { mkdirSync, rmSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { FPS } from '../src/edit'
import { pathBetween, type CursorPoint, type Mark } from '../src/timeline'

const STEP = 1000 / FPS

/**
 * One shot being filmed: every frame moves the page on by a 60th of a second and is saved as a JPEG. The page's clock
 * is paused and stepped, and so is every CSS transition and animation (the clock does not reach those), so motion is
 * filmed at its true speed however long a frame takes to save. The cursor's moves are recorded for the film to draw.
 */
export class Shot {
  n = 0
  track: CursorPoint[] = []
  marks: Mark[] = []
  /** below 1, slow motion */
  speed = 1
  private at: [number, number] | null = null
  private down = false

  constructor(readonly page: Page, readonly id: string, private dir: string, readonly frames: number, private stride = 1) {
    rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true })
  }

  private async step(ms: number) {
    await this.page.clock.runFor(ms)
    await this.page.evaluate((dt) => {
      const w = window as unknown as { __seen?: WeakSet<Animation> }
      const seen = (w.__seen ??= new WeakSet())
      for (const a of document.getAnimations()) {
        if (a.timeline !== document.timeline || a.playState === 'finished' || a.playState === 'idle') continue
        if (!seen.has(a)) { seen.add(a); a.pause(); a.currentTime = 0 }
        const t = Number(a.currentTime ?? 0) + dt, end = Number(a.effect?.getComputedTiming().endTime ?? Infinity)
        if (t >= end) a.finish(); else a.currentTime = t
      }
    }, ms)
  }

  /** move on one frame and save it; frames past the shot's length are not filmed */
  async frame() {
    if (this.n >= this.frames) return
    await this.step(STEP * this.speed)
    this.n++
    if ((this.n - 1) % this.stride === 0)
      await this.page.screenshot({ path: `${this.dir}/${String(this.n).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 })
    if (this.at) this.track.push({ f: this.n - 1, x: this.at[0], y: this.at[1], ...(this.down ? { down: true } : {}) })
  }

  /** note that something happened on the coming frame */
  mark(kind: Mark['kind']) { this.marks.push({ f: this.n, kind }) }

  async hold(frames: number) { for (let i = 0; i < frames; i++) await this.frame() }
  /** hold until a frame of the shot */
  async until(f: number) { await this.hold(f - this.n) }
  /** hold to the end of the shot */
  async finish() { await this.until(this.frames) }

  /** run the page on without filming (loading, settling) */
  async settle(ms: number) { for (let t = 0; t < ms; t += 50) await this.step(50) }

  /** put the cursor on screen without moving it there */
  place(x: number, y: number) { this.at = [x, y] }
  /** take the cursor off screen */
  lift() { this.at = null }

  async moveTo(to: [number, number], frames: number) {
    for (const p of pathBetween(this.at ?? [640, 760], to, frames)) {
      this.at = p
      await this.page.mouse.move(p[0], p[1])
      await this.frame()
    }
  }

  async click() {
    this.mark('click')
    this.down = true; await this.page.mouse.down(); await this.hold(5)
    await this.page.mouse.up(); this.down = false; await this.hold(1)
  }

  /** press, glide to a point and let go (turning the model) */
  async drag(to: [number, number], frames: number) {
    this.down = true; await this.page.mouse.down(); await this.hold(3)
    await this.moveTo(to, frames)
    await this.page.mouse.up(); this.down = false; await this.hold(1)
  }

  async press(key: string) { this.mark('key'); await this.page.keyboard.press(key); await this.hold(1) }

  /** scroll the window to y, eased, over some frames */
  async scrollTo(y: number, frames: number) {
    const y0 = await this.page.evaluate(() => window.scrollY)
    for (const [v] of pathBetween([y0, 0], [y, 0], frames)) {
      await this.page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), v)
      await this.frame()
    }
  }

  /** type into the focused field, at an uneven, human pace */
  async type(text: string) {
    const gaps = [3, 4, 3, 5, 3, 4]
    let i = 0
    for (const ch of text) { this.mark('key'); await this.page.keyboard.type(ch); await this.hold(gaps[i++ % gaps.length] + (ch === ' ' ? 1 : 0)) }
  }

  /** the middle of an element, in page pixels */
  async centre(selector: string): Promise<[number, number]> {
    const b = await this.page.locator(selector).first().boundingBox()
    if (!b) throw new Error(`${this.id}: nothing on screen for ${selector}`)
    return [b.x + b.width / 2, b.y + b.height / 2]
  }
}
