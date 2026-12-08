import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/dynamic', () => ({ default: () => function NoDeck() { return null } }))
vi.mock('next/image', () => ({ default: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} /> }))

import { HYMNS } from '@/ui/hymns'
import { piano } from '@/ui/piano'
import { clicks, lid, musicOn, sound } from '@/ui/sound'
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

  it('sets the music with the lid: arrows lift and lower it, Home closes it, and the click notes carry on', () => {
    render(<SongSchool />)
    const ctl = screen.getByRole('slider', { name: /music volume/i })
    expect(ctl).toHaveAttribute('aria-valuetext', 'lid closed, music silent')
    fireEvent.keyDown(ctl, { key: 'ArrowUp' })
    expect(sound.enabled()).toBe(true)
    fireEvent.keyDown(ctl, { key: 'End' })
    expect(ctl).toHaveAttribute('aria-valuetext', 'lid 100% open')
    fireEvent.keyDown(ctl, { key: 'PageDown' })
    expect(ctl).toHaveAttribute('aria-valuetext', 'lid 75% open')
    fireEvent.keyDown(ctl, { key: 'Home' })
    expect(ctl).toHaveAttribute('aria-valuetext', 'lid closed, music silent')
    // closing the lid silences the music only: the sound stays on, the clicks keep their level
    expect(sound.enabled()).toBe(true)
    expect(clicks.level()).toBe(0.3)
    // dropping the needle opens the lid again to where it was left
    fireEvent.click(screen.getByRole('button', { name: 'drop the needle' }))
    expect(lid.level()).toBe(0.75)
  })

  it('drops and lifts the needle without touching the click notes', () => {
    render(<SongSchool />)
    fireEvent.click(screen.getByRole('button', { name: 'drop the needle' }))
    expect(sound.enabled()).toBe(true)
    expect(musicOn()).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'lift the needle' }))
    expect(musicOn()).toBe(false)
    expect(sound.enabled()).toBe(true)
  })

  it('hands the record to another instrument', () => {
    render(<SongSchool />)
    expect(screen.getByRole('radio', { name: 'piano' })).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(screen.getByRole('radio', { name: 'organ' }))
    expect(piano.band()).toBe('organ')
    expect(screen.getByRole('radio', { name: 'organ' })).toHaveAttribute('aria-checked', 'true')
    fireEvent.keyDown(screen.getByRole('radio', { name: 'organ' }), { key: 'ArrowRight' })
    expect(piano.band()).toBe('piano')
  })
})
