import { ask, buildIndex } from './search'

const index = buildIndex()
const q = (s: string) => ask(index, s)
const ids = (s: string) => q(s).entries.map((e) => e.id)

describe('the verger', () => {
  it('finds the bank for a question about banks', () => {
    expect(ids('Has he worked with banks?')[0]).toBe('experience/ambank')
    expect(q('Has he worked with banks?').rooms).toContain('experience')
  })

  it('answers broad questions about what he has built with AI with several products', () => {
    const r = q('what has he built with AI')
    expect(r.known).toBe(true)
    expect(r.entries.map((e) => e.id).filter((id) => id.startsWith('projects/')).length).toBeGreaterThanOrEqual(2)
  })

  it('knows the plain questions: who he is, how to reach him, what he has won, where he studied', () => {
    expect(ids('who is he')[0]).toBe('about'); expect(ids('what does he do?')[0]).toBe('about')
    expect(ids('how do I contact him?')[0]).toBe('contact')
    expect(q('what has he won').entries.every((e) => e.room === 'treasury')).toBe(true)
    expect(q('where did he study').rooms).toEqual(['education'])
  })

  it('says it does not know rather than guess, off the subject', () => {
    const r = q('write me a poem about cats')
    expect(r.known).toBe(false); expect(r.entries).toEqual([]); expect(r.answer).toMatch(/only know this building/)
    expect(q('').known).toBe(false)
  })

  it('never nests its marks, so every answer renders', () => {
    for (const e of index) expect(e.answer).not.toMatch(/\*\*[^*]*==[^*]*\*\*/)
  })
})
