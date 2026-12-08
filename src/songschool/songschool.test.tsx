import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/dynamic', () => ({ default: () => function NoDeck() { return null } }))
vi.mock('next/image', () => ({ default: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} /> }))

import { HYMNS } from '@/ui/hymns'
import { piano } from '@/ui/piano'
import { sound, swell } from '@/ui/sound'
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

  it('sets how loud with the swell box: arrows open and close the shutters, Home shuts it', () => {
    render(<SongSchool />)
    const box = screen.getByRole('slider', { name: /music volume/i })
    expect(box).toHaveAttribute('aria-valuetext', 'shut, silent')
    fireEvent.keyDown(box, { key: 'ArrowUp' })
    expect(sound.enabled()).toBe(true)
    fireEvent.keyDown(box, { key: 'End' })
    expect(box).toHaveAttribute('aria-valuetext', 'shutters 100% open')
    fireEvent.keyDown(box, { key: 'PageDown' })
    expect(box).toHaveAttribute('aria-valuetext', 'shutters 75% open')
    fireEvent.keyDown(box, { key: 'Home' })
    expect(sound.enabled()).toBe(false)
    expect(box).toHaveAttribute('aria-valuetext', 'shut, silent')
    // where it was left is kept for when the sound comes back
    act(() => sound.set(true))
    expect(swell.level()).toBe(0.75)
    expect(box).toHaveAttribute('aria-valuetext', 'shutters 75% open')
  })

  it('a click opens a shut box to where it was left; dragging up opens it further', () => {
    render(<SongSchool />)
    const box = screen.getByRole('slider', { name: /music volume/i })
    fireEvent.pointerDown(box, { clientX: 100, clientY: 100, pointerId: 1 })
    fireEvent.pointerUp(box, { pointerId: 1 })
    expect(box).toHaveAttribute('aria-valuetext', 'shutters 70% open')
    fireEvent.pointerDown(box, { clientX: 100, clientY: 100, pointerId: 1 })
    fireEvent.pointerMove(box, { clientX: 100, clientY: 76, pointerId: 1 })
    fireEvent.pointerUp(box, { pointerId: 1 })
    expect(box).toHaveAttribute('aria-valuetext', 'shutters 90% open')
  })

  it('drops and lifts the needle', () => {
    render(<SongSchool />)
    fireEvent.click(screen.getByRole('button', { name: 'drop the needle' }))
    expect(sound.enabled()).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'lift the needle' }))
    expect(sound.enabled()).toBe(false)
  })
})
