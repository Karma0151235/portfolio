import type { Shot } from './shot'

/** a time of day in Kuala Lumpur (UTC+8), on the day the film is set */
export const kl = (h: number, m = 0) => new Date(Date.UTC(2026, 11, 9, h - 8, m))

export type SceneDef = {
  id: string
  /** where the scene opens, and when (the page's clock is paused there) */
  path: string
  time: Date
  reducedMotion?: boolean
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
    // the model, as it first appears, at sunrise
    id: 'title', path: HOME, time: kl(7, 40), warmup: 0,
    shoot: (s) => s.hold(180),
  },
  {
    id: 'orbit', path: HOME, time: kl(10), warmup: 1500,
    shoot: (s) => s.hold(210),
  },
  {
    // into the transept from the plan: the camera flies down into the room, then a project is opened
    id: 'projects', path: HOME, time: kl(11), warmup: 1500,
    shoot: async (s) => {
      s.place(1300, 900)
      await s.hold(10)
      await s.moveTo(await s.centre(navLink('projects')), 30)
      await s.click()
      await s.hold(75)
      await s.moveTo(await s.centre('text=Aegis'), 36)
      await s.hold(20)
      await s.click()
      await s.hold(45)
      await s.scrollTo(700, 60)
      await s.hold(30)
    },
  },
  {
    id: 'experience', path: HOME, time: kl(13), warmup: 1500,
    shoot: async (s) => {
      s.place(900, 950)
      await s.hold(8)
      await s.moveTo(await s.centre(navLink('experience')), 26)
      await s.click()
      await s.hold(80)
      await s.moveTo(await s.centre('text=Strategic Transformation'), 40)
      await s.hold(50)
    },
  },
  {
    // the Song School: the needle drops and the record turns (the capture is muted; the film has its own music)
    id: 'songschool', path: '/song-school?me', time: kl(14), warmup: 800,
    shoot: async (s) => {
      s.place(1400, 1000)
      await s.hold(15)
      await s.moveTo(await s.centre('text=drop the needle'), 32)
      await s.click()
      await s.hold(40)
      await s.moveTo(await s.centre('[aria-label="Instrument playing the record"] >> text=organ'), 30)
      await s.click()
      await s.hold(70)
    },
  },
  {
    id: 'tracingfloor', path: '/tracing-floor?me', time: kl(15), warmup: 800,
    shoot: async (s) => {
      await s.hold(20)
      const y = await s.page.locator('[aria-label="By the numbers"]').evaluate((el) => el.getBoundingClientRect().top + window.scrollY - 160)
      await s.scrollTo(y, 75)
      await s.hold(85)
    },
  },
  {
    // the sun study in fast motion: a day on the model, 6:30 am round to 6:30 am, the camera still
    id: 'sunstudy', path: HOME, time: kl(6, 30), reducedMotion: true, warmup: 1500,
    shoot: async (s) => {
      const frames = 165, t0 = kl(6, 30).getTime()
      for (let i = 0; i < frames; i++) {
        await s.page.clock.setSystemTime(new Date(t0 + (i / (frames - 1)) * 24 * 3_600_000))
        await s.page.clock.fastForward(30_000) // the page reads the sky every half minute; this fires that once
        await s.frame()
      }
    },
  },
  {
    // visitors walking the plan; then the bell is rung and a note begun (it is never sent)
    id: 'visitors', path: HOME, time: kl(16), warmup: 2500,
    shoot: async (s) => {
      s.place(1500, 950)
      await s.hold(45)
      await s.moveTo(bell(s), 45)
      await s.hold(6)
      await s.click()
      await s.hold(30)
      await s.type('Lovely building. Hello from the tour!')
      await s.hold(10)
      await s.moveTo(await s.centre('text=Sign the visitors\' book'), 28)
      await s.click()
      await s.hold(45)
    },
  },
  {
    id: 'end', path: HOME, time: kl(17, 40), warmup: 1500,
    shoot: (s) => s.hold(150),
  },
]
