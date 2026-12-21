import { VERTICAL_NAMES } from './verticals'
import { experience, work, education, repository, recognition, site, allStories } from '.'
import { BUILDER_NAMES } from './types'

const text = (s: unknown) => JSON.stringify(s)

describe('stories', () => {
  it('have unique slugs across experience and work', () => {
    const slugs = allStories.map((s) => s.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    expect(experience.map((s) => s.slug)).toEqual(['junzo', 'ambank', 'axium'])
    expect(work.map((s) => s.slug)).toEqual(['finintel', 'aegis', 'terang', 'minto', 'maustudy', 'mst'])
  })
  it('each have exactly three steps', () => {
    for (const s of allStories) expect(s.steps).toHaveLength(3)
  })
  it('never label the story structure or say product manager', () => {
    for (const s of allStories) expect(text(s)).not.toMatch(/situation|complication|resolution|product manager/i)
  })
  it('carry three or four outcomes', () => {
    for (const s of allStories) {
      expect(s.outcomes.length).toBeGreaterThanOrEqual(3)
      expect(s.outcomes.length).toBeLessThanOrEqual(4)
    }
  })
  it('only link to https URLs', () => {
    for (const s of allStories) {
      for (const k of ['live', 'repo', 'post'] as const) {
        const u = s.media?.[k]
        if (u) expect(u).toMatch(/^https:\/\//)
      }
    }
  })
  it('use known figure builders', () => {
    for (const s of allStories) for (const st of s.steps) expect(BUILDER_NAMES).toContain(st.figure.builder)
  })
})

describe('projects room', () => {
  it('gives every project one vertical, and marks the public-good ones', () => {
    for (const s of work) expect(VERTICAL_NAMES).toContain(s.vertical)
    expect(work.filter((s) => s.publicGood).map((s) => s.slug)).toEqual(['aegis', 'terang', 'maustudy'])
  })
})

describe('other content', () => {
  it('has five education strata, school at the bottom, with formation woven into St Paul\'s', () => {
    expect(education).toHaveLength(5)
    expect(education[0]).toMatchObject({ id: 'igcse', points: ['8 A* and 2 A'] })
    expect(text(education.find((e) => e.id === 'stpauls'))).toContain('Idris Jala')
  })
  it('has a repository with products including the Scratch game', () => {
    expect(repository.products.some((p) => p.embed?.includes('scratch.mit.edu/projects/1214415053/embed'))).toBe(true)
  })
  it('has the headline and recognition', () => {
    expect(site.headline).toBe('From the business case to the build.')
    expect(recognition.length).toBeGreaterThanOrEqual(6)
  })
})
