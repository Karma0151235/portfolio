import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { flight, PICKUP } from './dove'
import { parseLetter, saveLetter, wayOf, type Letter } from './letter'
import { inked } from './Ink'
import { pluck, ring, sway, type Pluck } from './string'
import { LetterForm } from './LetterForm'

const L: Letter = { name: 'Aisha', contact: 'a@b.co', way: 'email', message: 'Hello' }
const kv = () => {
  const n = new Map<string, number>(), lists: string[] = []
  return { lists, get: async () => null, set: async () => 1, mget: async () => [], expire: async () => 1, lrange: async () => [], ltrim: async () => 1,
    incr: async (k: string) => { n.set(k, (n.get(k) ?? 0) + 1); return n.get(k)! }, lpush: async (_k: string, v: string) => lists.unshift(v) }
}

describe('a letter, checked', () => {
  it('knows an email from a phone number, and either from neither', () => {
    expect([wayOf('a@b.co'), wayOf('+60 12 345 6789'), wayOf('call me')]).toEqual(['email', 'phone', null])
  })
  it('keeps the line breaks of the message, and nothing that could break a header', () => {
    expect(parseLetter({ name: 'A\r\nBcc: x', contact: 'a@b.co', message: ' one\r\ntwo ' })).toEqual({ name: 'A  Bcc: x', contact: 'a@b.co', way: 'email', message: 'one\ntwo' })
  })
  it('refuses one with nothing in it or no way to answer', () => {
    expect(parseLetter({ contact: 'a@b.co', message: '  ' })).toBeNull()
    expect(parseLetter({ contact: 'nope', message: 'hi' })).toBeNull()
  })
})

describe('a letter, sent', () => {
  it('is kept, and refused after five a day', async () => {
    const k = kv()
    for (let i = 0; i < 5; i++) expect((await saveLetter(k, L, 'v', 0, [])).status).toBe(200)
    expect((await saveLetter(k, L, 'v', 0, [])).status).toBe(429)
    expect(k.lists).toHaveLength(5)
  })
  it('only says it was sent if it was kept or reached him', async () => {
    expect((await saveLetter(null, L, 'v', 0, [async () => false, async () => { throw new Error('down') }])).status).toBe(503)
    expect((await saveLetter(null, L, 'v', 0, [async () => false, async () => true])).status).toBe(200)
  })
})

describe('the letter form', () => {
  beforeEach(() => {
    localStorage.clear()
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
  })
  afterEach(() => vi.unstubAllGlobals())
  const write = async () => {
    await userEvent.type(screen.getByLabelText('Write to me', { selector: 'textarea' }), 'Hello there')
    await userEvent.type(screen.getByLabelText('Your name'), 'Aisha Rahman')
  }
  it('asks for a way to reply, then thanks them by name', async () => {
    const post = vi.fn(async () => new Response('{"ok":true}')); vi.stubGlobal('fetch', post)
    render(<LetterForm />)
    await write()
    await userEvent.click(screen.getByRole('button', { name: /send/i }))
    expect(screen.getByRole('alert')).toHaveTextContent(/so I can reply/)
    expect(post).not.toHaveBeenCalled()
    await userEvent.type(screen.getByLabelText('Email or phone'), 'a@b.co')
    await userEvent.click(screen.getByRole('button', { name: /send/i }))
    expect(await screen.findByRole('heading', { name: 'Thanks, Aisha.' })).toHaveFocus()
    expect(JSON.parse((post.mock.calls as unknown as [string, RequestInit][])[0][1].body as string)).toEqual({ name: 'Aisha Rahman', contact: 'a@b.co', message: 'Hello there' })
  })
  it('keeps what was written when it could not be sent, and offers email', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 503 })))
    render(<LetterForm email="me@x.co" />)
    await write()
    fireEvent.change(screen.getByLabelText('Email or phone'), { target: { value: 'a@b.co' } })
    await userEvent.click(screen.getByRole('button', { name: /send/i }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/didn’t send/))
    expect(screen.getByLabelText('Write to me', { selector: 'textarea' })).toHaveValue('Hello there')
    expect(screen.getByRole('link', { name: /email them/ })).toHaveAttribute('href', 'mailto:me@x.co?body=Hello%20there')
  })
})

describe('the dove', () => {
  it('leaves its perch, meets the letter, and leaves the page', () => {
    for (const [w, h] of [[1440, 820], [390, 844]]) {
      const at: [number, number] = [w / 2, h / 2]
      const from: [number, number] = [w * 0.6, h * 0.3]
      expect(flight(0, from, at, w, h)).toEqual(from)
      const [x, y] = flight(PICKUP, from, at, w, h); expect(x).toBeCloseTo(at[0]); expect(y).toBeCloseTo(at[1])
      const end = flight(1, from, at, w, h); expect(end[0]).toBeGreaterThan(w + 60); expect(end[1]).toBeLessThan(-60)
    }
  })
})

describe('the ink', () => {
  const said = (c: { c: string }[]) => c.map((x) => x.c).join('')
  it('goes on wet only where something was just typed, wherever that is', () => {
    const one = inked([], 'helo', 0), two = inked(one, 'hello', 10)
    expect(said(two)).toBe('hello')
    expect(two.filter((x) => x.id >= 10)).toHaveLength(1)
    expect(two[0].id).toBe(one[0].id)
  })
  it('leaves a paste dry, and never keeps many letters wet', () => {
    expect(inked([], 'a long line pasted in', 0).some((x) => x.wet)).toBe(false)
    let c = inked([], '', 0)
    for (let i = 1; i <= 200; i++) c = inked(c, 'x'.repeat(i), i * 300)
    expect(c.filter((x) => x.wet).length).toBeLessThanOrEqual(40)
  })
})

describe('the line being written on', () => {
  const hard = Array.from({ length: 30 }, (_, i): Pluck => ({ t: i * 40, x: 200, a: 4.6 })).reduce(pluck, [] as Pluck[])
  it('moves most where it was plucked, is tied at both ends, and comes to rest', () => {
    const one: Pluck[] = [{ t: 0, x: 200, a: 3 }]
    expect(sway(one, 0, 200, 440)).toBeCloseTo(3)
    expect(Math.abs(sway(one, 0, 320, 440))).toBeLessThan(0.1)
    expect(sway(one, 0, 0, 440)).toBeCloseTo(0); expect(sway(one, 0, 440, 440)).toBeCloseTo(0)
    expect(Math.abs(sway(one, 1200, 200, 440))).toBeLessThan(0.05)
    expect(ring([], 0, 440, 30)).toBe('M0 30.0H440')
  })
  it('never swings into the words, however fast the typing', () => {
    for (let t = 1160; t < 2000; t += 7) for (let x = 0; x <= 440; x += 20) expect(sway(hard, t, x, 440)).toBeGreaterThanOrEqual(-4)
  })
})
