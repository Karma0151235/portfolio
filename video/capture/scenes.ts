import { BEAT, SHOTS, type ShotDef } from '../src/edit'
import { easeInOut } from '../src/timeline'
import type { Shot } from './shot'

/** a time of day in Kuala Lumpur (UTC+8), on the day the film is set */
export const kl = (h: number, m = 0) => new Date(Date.UTC(2026, 11, 9, h - 8, m))

export type SceneDef = {
  id: string
  frames: number
  /** where the shot opens, and when (the page's clock is paused there) */
  path: string
  time: Date
  /** pixel density: 1.5 fills the film's frame exactly; shots the camera goes close on take more */
  density: number
  /** ms the page runs, unfilmed, before the first frame */
  warmup?: number
  shoot: (s: Shot) => Promise<void>
}

const HOME = '/?me&film'
const navLink = (name: string) => `nav[aria-label="Rooms"] >> text="${name}"`

/** a story's drawing on its own: its window fills the right two thirds, everything else on the page is hidden */
const alone = (step: number) => `
  header, footer, main * { visibility: hidden }
  [class*=window] { position: fixed !important; inset: 0 0 0 36% !important; height: 100vh !important; border-radius: 0 !important }
  [class*=window] canvas { visibility: visible !important }
  [class*=reel] { transform: none !important; height: 100% !important }
  [class*=reel] > * { display: none !important }
  [class*=reel] > :nth-child(${step + 1}) { display: block !important; position: absolute !important; inset: 0 !important; height: 100% !important; opacity: 1 !important; transform: none !important; transition: none !important }
  [class*=reel] figure { position: absolute !important; inset: 0 !important; height: 100% !important; background: none !important }
  [class*=reel] figure > :not(canvas):not(:has(canvas)) { display: none !important }`

/** films a drawing building itself, by scrolling its step through the page as a reader would */
function drawing(def: ShotDef): SceneDef {
  const { path, step, from = 0, to = 1.02, over = 180 } = def.figure!
  return {
    id: def.id, frames: def.beats * BEAT, path, time: kl(11), density: 1.5,
    shoot: async (s) => {
      await s.page.addStyleTag({ content: alone(step) })
      const go = (p: number) => s.page.evaluate(([i, q]) => {
        const r = document.querySelectorAll('[class*=beat]')[i].getBoundingClientRect(), H = innerHeight
        window.scrollTo({ top: window.scrollY + r.top - (H - q * (H + r.height) * 0.45), behavior: 'instant' })
      }, [step, p] as const)
      await go(from); await s.settle(1200)
      for (let i = 0; i < over; i++) { await go(from + (to - from) * easeInOut(0.12 + 0.88 * (i / (over - 1)))); await s.frame() }
      await s.finish()
    },
  }
}

const SITE: Record<string, Omit<SceneDef, 'id' | 'frames'>> = {
  // the model as it first appears; the cursor turns it, then goes into a room: the camera flies down and the floor
  // becomes the page
  home: { path: HOME, time: kl(9, 30), density: 2, warmup: 250, shoot: async (s) => {
    await s.until(170)
    s.place(1010, 640)
    await s.moveTo([950, 330], 45)
    await s.drag([780, 320], 85)
    await s.until(318)
    await s.moveTo(await s.centre(navLink('experience')), 44)
    await s.click(); s.mark('dive')
    await s.until(460)
    s.lift()
    await s.scrollTo(150, 70)
    await s.finish()
  } },
  // a question in plain words, the answer written out, and the room it points to
  ask: { path: HOME, time: kl(13), density: 2, warmup: 2500, shoot: async (s) => {
    s.place(620, 560)
    await s.moveTo(await s.centre('#verger'), 45)
    await s.click()
    await s.until(80)
    await s.type('What AI products has he built?')
    await s.hold(14)
    await s.press('Enter'); s.mark('answer')
    await s.until(385)
    await s.moveTo(await s.centre('[aria-label="The verger\'s answer"] a'), 36)
    await s.hold(6)
    await s.click(); s.mark('dive')
    await s.finish()
  } },
  projects: { path: '/projects', time: kl(13), density: 2, shoot: async (s) => {
    // the ring in full view as its pillars go up
    await s.page.evaluate(() => window.scrollTo({ top: 235, behavior: 'instant' }))
    await s.settle(250)
    await s.finish()
  } },
  // the switch, close up and in slow motion; the night spreads out of it as ink; the model turns in the dark
  night: { path: HOME, time: kl(18, 30), density: 3, warmup: 2500, shoot: async (s) => {
    s.place(1180, 120)
    // pressed at its foot, so the pointer never covers the two balls
    const [x, y] = await s.centre('[role="switch"][aria-label="Dark mode"]')
    await s.moveTo([x + 4, y + 11], 24)
    await s.click()
    s.speed = 0.3; s.mark('swing')
    await s.hold(16); s.mark('strike') // the balls meet 120 ms after the press
    await s.until(100)
    s.speed = 1
    await s.until(170)
    await s.moveTo([1000, 420], 40)
    await s.drag([700, 405], 130)
    s.lift()
    await s.finish()
  } },
}

export const SCENES: SceneDef[] = SHOTS.map((d) => d.figure ? drawing(d) : { id: d.id, frames: d.beats * BEAT, ...SITE[d.id] })
