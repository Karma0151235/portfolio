import type { Outcome } from './types'

/** the day the log was exported: the page says so, since none of it is live (scripts/lifting.py takes the same date) */
export const AS_OF = '2026-12-28'
export const HEVY = 'https://hevy.com/user/karmaa35'

export const BESTS: Outcome[] = [
  { value: 185, caption: 'of 190 weeks trained since May 2023' },
  { value: 190, suffix: ' kg', caption: 'Squat, November 2025' },
  { value: 120, suffix: ' kg', caption: 'Bench press, October 2026' },
  { value: 220, suffix: ' kg', caption: 'Sumo deadlift, February 2026' },
]

export type LiftKey = 'squat' | 'bench' | 'sumo' | 'larsen' | 'conv' | 'sldl' | 'incline'
export const LIFT_NAMES: Record<LiftKey, string> = {
  squat: 'Squat', bench: 'Bench press', sumo: 'Sumo deadlift', larsen: 'Larsen press',
  conv: 'Conventional deadlift', sldl: 'Straight-leg deadlift', incline: 'Incline dumbbell press',
}

/** `day` ties a clip to its session on the wall */
export type Clip = { src: string; set: string; day: string; code: string; ratio: string }
export const CLIPS: Partial<Record<LiftKey, Clip[]>> = {
  squat: [{ src: '/lifting/squat-190.mp4', set: '190 × 1', day: '2025-11-01', code: 'M20W4D4', ratio: '720 / 960' }],
  bench: [{ src: '/lifting/bench-120.mp4', set: '120 × 1', day: '2026-10-27', code: 'M31W4D1', ratio: '720 / 1418' }],
  sumo: [
    { src: '/lifting/deadlift-210.mp4', set: '210 × 4', day: '2026-12-03', code: 'M32W4D2', ratio: '720 / 1280' },
    { src: '/lifting/deadlift-220.mp4', set: '220 × 1', day: '2026-02-07', code: 'M23W4D4', ratio: '720 / 960' },
  ],
}

const MAP_SITE = 'https://www.powerliftingmalaysia.com/content'
export const NOVICE_CUP = `${MAP_SITE}/52-strength-academy-classic-2024`
/** kilograms at the Novice Cup, and the best in training since */
export const MEET: [name: string, then: number, now: number][] = [['Squat', 150, 190], ['Bench', 85, 120], ['Deadlift', 172.5, 220]]
export const VOLUNTEERED = [
  { name: 'Strength Academy Classic 2024', where: 'January 2024, Kuala Lumpur', href: `${MAP_SITE}/52-strength-academy-classic-2024` },
  { name: 'Bench Press Championships 2024', where: 'March 2024, Sunway University', href: `${MAP_SITE}/55-bench-press-championships-2024` },
  { name: 'Strength Academy Classic 2025', where: 'January 2025, Kuala Lumpur', href: `${MAP_SITE}/61-strength-academy-classic-2025` },
]

export const EXPERIMENTS = {
  wrist: { name: 'The wrist', text: 'I hurt my wrist in March 2026, after about a year with my bench stuck around the same number. Heavy barbell work aggravated it, so my coach and I moved most of my pressing over to dumbbells, which didn’t. In July I started building the barbell back up with slower reps and wrist wraps, and kept the dumbbells in. I pressed 120 for the first time in October. I can’t say which part of that did it.' },
  days: { name: 'Four days to three', text: 'In April 2026 my coach moved me from four days a week to three. I still do about sixty working sets a week, so each session got longer. The change landed in the middle of the wrist injury, which makes the two hard to pull apart.' },
  again: { name: '180, again', text: 'I squatted 180 for the first time in March 2025 and 190 that November. I haven’t had to test 190 since, so I’ve been working on making 180 more comfortable. I’ve had it on my back in ten sessions so far, twice for a double.' },
  four: { name: '210 for four', text: 'On 3 December 2026 I pulled 210 for four. The usual formula reads that as about 238 for a single. The most I’ve pulled is 220, in February, so I won’t know until I test it.' },
}
