import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/dynamic', () => ({ default: () => function NoDeck() { return null } }))
vi.mock('next/image', () => ({ default: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} /> }))

import { HYMNS } from '@/ui/hymns'
import { piano } from '@/ui/piano'
import { DYNAMICS, dynamic, sound } from '@/ui/sound'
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

  it('sets how loud with the hairpin: arrows move a dynamic, Home is tacet', () => {
    render(<SongSchool />)
    const pin = screen.getByRole('slider', { name: 'Music volume' })
    expect(pin).toHaveAttribute('aria-valuetext', 'silent')
    fireEvent.keyDown(pin, { key: 'ArrowRight' })
    expect(sound.enabled()).toBe(true)
    expect(pin).toHaveAttribute('aria-valuetext', DYNAMICS[dynamic.level()].name)
    fireEvent.keyDown(pin, { key: 'End' })
    expect(pin).toHaveAttribute('aria-valuetext', 'forte')
    fireEvent.keyDown(pin, { key: 'ArrowLeft' })
    expect(pin).toHaveAttribute('aria-valuetext', 'mezzo-forte')
    fireEvent.keyDown(pin, { key: 'Home' })
    expect(sound.enabled()).toBe(false)
    expect(pin).toHaveAttribute('aria-valuetext', 'silent')
    // the level is kept for when the sound comes back
    act(() => sound.set(true))
    expect(pin).toHaveAttribute('aria-valuetext', 'mezzo-forte')
  })

  it('drops and lifts the needle', () => {
    render(<SongSchool />)
    fireEvent.click(screen.getByRole('button', { name: 'drop the needle' }))
    expect(sound.enabled()).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'lift the needle' }))
    expect(sound.enabled()).toBe(false)
  })
})
