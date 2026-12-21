import type { Shot } from './shot'

/** a time of day in Kuala Lumpur (UTC+8), on the day the film is set */
export const kl = (h: number, m = 0) => new Date(Date.UTC(2026, 11, 9, h - 8, m))

export type SceneDef = {
  id: string
  /** where the scene opens, and when (the page's clock is paused there) */
  path: string
  time: Date
  reducedMotion?: boolean
  /** opens in dark mode */
  dark?: boolean
  /** ms the page runs, unfilmed, before the first frame */
  warmup?: number
  shoot: (s: Shot) => Promise<void>
}

const HOME = '/?me&film'
const bell = (s: Shot) => async (): Promise<[number, number]> => {
  const v = await s.page.locator('[data-bell]').getAttribute('data-bell')
  const [x, y] = (v ?? '960,540').split(',').map(Number)
  return [x, y]
}
const navLink = (name: string) => `nav[aria-label="Rooms"] >> text="${name}"`

export const SCENES: SceneDef[] = [
  {
    // the model, as it first appears, at sunrise; who he is
    id: 'title', path: HOME, time: kl(7, 40), warmup: 0,
    shoot: (s) => s.hold(210),
  },
  {
    // the plan is the menu: the cursor takes hold of the model and turns it
    id: 'turn', path: HOME, time: kl(10), warmup: 1500,
    shoot: async (s) => {
      s.place(1500, 900)
      await s.hold(20)
      await s.moveTo([1300, 640], 30)
      await s.drag([820, 600], 45)
      await s.hold(85)
    },
  },
  {
    // a room: the camera flies down into Experience and the floor becomes the page
    id: 'enter', path: HOME, time: kl(11), warmup: 1500,
    shoot: async (s) => {
      s.place(700, 900)
      await s.hold(12)
      await s.moveTo(await s.centre(navLink('experience')), 30)
      await s.click()
      await s.hold(110)
      await s.scrollTo(560, 70)
      await s.hold(70)
    },
  },
  {
    // the verger: a question asked in plain words, the answer written out with the rooms that hold it
    id: 'verger', path: HOME, time: kl(13), warmup: 1500,
    shoot: async (s) => {
      s.place(900, 800)
      await s.hold(10)
      await s.moveTo(await s.centre('#verger'), 30)
      await s.click()
      await s.type('What has he built?')
      await s.hold(8)
      await s.press('Enter')
      await s.hold(150)
    },
  },
  {
    // ⌘K: straight to a story, which draws itself in as you scroll
    id: 'palette', path: HOME, time: kl(14), warmup: 1500,
    shoot: async (s) => {
      await s.hold(15)
      await s.press('Meta+k')
      await s.hold(20)
      await s.type('aegis')
      await s.hold(15)
      await s.press('Enter')
      await s.hold(80)
      await s.scrollTo(1500, 100)
      await s.hold(40)
    },
  },
  {
    // the Song School: the site's music comes off a turntable; a record is picked from the crate and set playing
    id: 'song', path: '/song-school?me', time: kl(15), warmup: 1500,
    shoot: async (s) => {
      s.place(1500, 950)
      await s.hold(15)
      await s.moveTo(await s.centre('button[aria-label="Scarborough Fair"]'), 40)
      await s.click()
      await s.hold(110)
    },
  },
  {
    // visitors walking the plan; the bell is rung and its card opens (nothing is sent)
    id: 'visitors', path: HOME, time: kl(16), warmup: 2500,
    shoot: async (s) => {
      s.place(1500, 950)
      await s.hold(40)
      await s.moveTo(bell(s), 45)
      await s.hold(6)
      await s.click()
      await s.hold(90)
    },
  },
  {
    // dark mode: the switch is flipped and the night spreads out of it as ink, the model still turning underneath
    id: 'ink', path: HOME, time: kl(18, 30), warmup: 1500,
    shoot: async (s) => {
      s.place(1300, 700)
      await s.hold(12)
      await s.moveTo(await s.centre('[role="switch"][aria-label="Dark mode"]'), 40)
      await s.click()
      await s.hold(75)
      await s.moveTo([1300, 640], 30)
      await s.drag([900, 620], 40)
      await s.hold(40)
    },
  },
  {
    id: 'end', path: HOME, time: kl(18, 45), warmup: 1500, dark: true,
    shoot: (s) => s.hold(150),
  },
]
