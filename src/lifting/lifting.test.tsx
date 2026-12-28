import { existsSync, readFileSync } from 'node:fs'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AS_OF, BESTS, CLIPS, EXPERIMENTS, LIFT_NAMES, MEET } from '@/content/lifting'
import { ticks } from './Chart'
import { Experiments } from './Experiments'
import { Lifts } from './Lifts'
import { LOG } from './log'
import { reach, REST, RIGS, tempo } from './rigs'
import { codeOf, group } from './SessionSheet'
import type { Sessions } from './types'
import { courses, Wall } from './Wall'

const data = JSON.parse(readFileSync('public/lifting/sessions.json', 'utf8')) as Sessions
const top = (k: string) => LOG.lifts.find((l) => l.k === k)!.top

beforeAll(() => {
  // jsdom has no modal dialogs
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false }
  HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve())
  HTMLMediaElement.prototype.pause = vi.fn()
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(data) })))
})
afterAll(() => vi.unstubAllGlobals())

describe('what the page claims, against the log', () => {
  it('weeks trained and best lifts', () => {
    expect(BESTS.map((b) => b.value)).toEqual([LOG.weeks, top('squat')[0], top('bench')[0], top('sumo')[0]])
    expect(BESTS[0].caption).toContain(`of ${LOG.span} weeks`)
    expect(MEET.map((m) => m[2])).toEqual([top('squat')[0], top('bench')[0], top('sumo')[0]])
  })
  it('180 squatted in ten sessions, twice for a double, 190 once', () => {
    expect(EXPERIMENTS.again.text).toContain('ten sessions')
    expect(LOG.sq.filter((q) => q[3])).toHaveLength(10)
    expect(LOG.sq.filter((q) => q[1] === 180 && q[2] === 2)).toHaveLength(2)
    expect(LOG.sq.filter((q) => q[1] === 190)).toHaveLength(1)
  })
  it('no session is later than the date on the wall, and every one is there', () => {
    expect(data.ses).toHaveLength(LOG.sessions)
    expect(data.ses.every((s) => s.day <= AS_OF)).toBe(true)
  })
  it('each clip exists, and its set is in that day’s log', () => {
    for (const [k, list] of Object.entries(CLIPS)) for (const c of list) {
      expect(existsSync(`public${c.src}`), c.src).toBe(true)
      const s = data.ses.find((q) => q.day === c.day && q.c === c.code)!, name = LOG.lifts.find((l) => l.k === k)!.name
      const sets = s.x.filter((x) => data.names[x[0]] === name).flatMap((x) => x[1]).map((b) => `${b[0]} × ${b[1]}`)
      expect(sets, c.src).toContain(c.set)
    }
  })
})

describe('the drawings', () => {
  it('lays every session once, in as many courses as the space kept for the wall', () => {
    const rows = courses(data.ses)
    expect(rows).toHaveLength(LOG.rows)
    expect(rows.flat().sort((a, b) => a - b)).toEqual(data.ses.map((_, i) => i))
  })
  it('limbs keep their length wherever they reach', () => {
    const [a, k, b] = reach([0, 0], [30, 40], 38, 36, -1)
    expect(Math.hypot(k[0] - a[0], k[1] - a[1])).toBeCloseTo(38, 1)
    expect(Math.hypot(k[0] - b[0], k[1] - b[1])).toBeCloseTo(36, 1)
  })
  it('every lift draws at every point of a rep', () => {
    for (const k of Object.keys(LIFT_NAMES) as (keyof typeof RIGS)[]) for (let p = 0; p < 1; p += 0.05) expect(Object.values(RIGS[k](tempo(p))).join('')).not.toMatch(/NaN|undefined/)
    expect(tempo(REST)).toBeGreaterThan(0.4)
  })
  it('scales are marked at round numbers', () => expect(ticks(78, 126)).toEqual([80, 100, 120]))
  it('writes exercises and repeated sets short', () => {
    expect(codeOf('Sumo Deadlift')).toBe('SDL')
    expect(codeOf('Triceps Pushdown (Cable)')).toBe('TP·C')
    expect(group([[100, 5, 0], [100, 5, 0], [90, 5, 0]]).map((g) => g.times)).toEqual([2, 1])
  })
})

describe('the room', () => {
  it('a stone opens its session, steps to the next, and closes', async () => {
    const { container } = render(<Wall />)
    await waitFor(() => expect(container.querySelectorAll('rect[data-i]')).toHaveLength(LOG.sessions))
    fireEvent.click(container.querySelector('rect[data-i="0"]')!)
    expect(screen.getByRole('dialog', { name: '10 May 2023' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Earlier session' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Later session' }))
    expect(screen.getByText(/stone 2 of/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Close/ }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
  it('a lift opens its history; its film waits behind a button', () => {
    const { container } = render(<Lifts />)
    fireEvent.click(screen.getByRole('button', { name: /^Squat/ }))
    expect(container.querySelector('video')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '▶ Watch 190 × 1' }))
    expect(container.querySelector('video')).toHaveAttribute('src', '/lifting/squat-190.mp4')
    expect(screen.getByRole('dialog', { name: '190 × 1' })).toBeInTheDocument()
  })
  it('the chips change the experiment', () => {
    render(<Experiments />)
    fireEvent.click(screen.getByRole('button', { name: '180, again' }))
    expect(screen.getByText(EXPERIMENTS.again.text)).toBeInTheDocument()
  })
})
