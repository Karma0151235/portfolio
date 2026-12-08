import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/dynamic', () => ({ default: () => function NoDeck() { return null } }))
vi.mock('next/image', () => ({ default: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} /> }))

import { HYMNS } from '@/ui/hymns'
import { piano } from '@/ui/piano'
import { lid, sound } from '@/ui/sound'
import { SLEEVES } from './sleeves'
import { SongSchool } from './SongSchool'

beforeEach(() => { localStorage.clear(); act(() => sound.set(false)) })

describe('Song School', () => {
  it('has a public-domain sleeve with a description and a source for every record', () => {
    for (const h of HYMNS) {
      const s = SLEEVES[h.id]
      expect(s, h.id).toBeDefined()
      expect(s.alt.length).toBeGreaterThan(10)
      expect(s.page).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
    }
  })

  it('puts a record on when its sleeve is chosen, and switches the sound on', () => {
    render(<SongSchool />)
    const pick = HYMNS[5]
    fireEvent.click(screen.getByRole('button', { name: pick.title }))
    expect(piano.hymn().id).toBe(pick.id)
    expect(sound.enabled()).toBe(true)
    expect(screen.getByRole('button', { name: pick.title })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(1)
  })

  it('sets how loud with the lid: arrows lift and lower it, Home closes it', () => {
    render(<SongSchool />)
    const ctl = screen.getByRole('slider', { name: /music volume/i })
    expect(ctl).toHaveAttribute('aria-valuetext', 'lid closed, silent')
    fireEvent.keyDown(ctl, { key: 'ArrowUp' })
    expect(sound.enabled()).toBe(true)
    fireEvent.keyDown(ctl, { key: 'End' })
    expect(ctl).toHaveAttribute('aria-valuetext', 'lid 100% open')
    fireEvent.keyDown(ctl, { key: 'PageDown' })
    expect(ctl).toHaveAttribute('aria-valuetext', 'lid 75% open')
    fireEvent.keyDown(ctl, { key: 'Home' })
    expect(sound.enabled()).toBe(false)
    expect(ctl).toHaveAttribute('aria-valuetext', 'lid closed, silent')
    // where it was left is kept for when the sound comes back
    act(() => sound.set(true))
    expect(lid.level()).toBe(0.75)
    expect(ctl).toHaveAttribute('aria-valuetext', 'lid 75% open')
  })

  it('drops and lifts the needle', () => {
    render(<SongSchool />)
    fireEvent.click(screen.getByRole('button', { name: 'drop the needle' }))
    expect(sound.enabled()).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'lift the needle' }))
    expect(sound.enabled()).toBe(false)
  })
})
