import { readFileSync } from 'node:fs'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { parseResume, inline } from './parse'
import { ResumeSheet } from './ResumeSheet'

const tex = readFileSync('src/resume/main.tex', 'utf8')
const blocks = parseResume(tex)

describe('the résumé source', () => {
  it('carries no phone number (the repo is public)', () => {
    expect(tex).not.toMatch(/tel:|177340813/)
  })
})

describe('parseResume', () => {
  it('reads the header, every section and every entry, in order', () => {
    const header = blocks.find((b) => b.kind === 'header')!
    expect(header.kind === 'header' && header.name).toBe('Stephen Tee Wei Xin')
    expect(blocks.filter((b) => b.kind === 'section').map((b) => b.kind === 'section' && b.title))
      .toEqual(['Education', 'Professional Experience', 'Select Programmes & Competitions', 'Skills'])
    expect(blocks.filter((b) => b.kind === 'entry')).toHaveLength(13)
  })

  it('keeps every source line: the blocks put back together are the file', () => {
    expect(blocks.map((b) => b.src).join('\n')).toBe(tex.replace(/\r\n/g, '\n'))
  })

  it('sets inline TeX: bold, escapes, dashes', () => {
    expect(inline('\\textbf{A \\& B}, 60\\% -- done')).toEqual([{ text: 'A & B', bold: true }, { text: ', 60% – done' }])
  })
})

describe('ResumeSheet', () => {
  it('turns from the typeset page to its source and back', () => {
    render(<ResumeSheet blocks={blocks} pdf="/r.pdf" />)
    expect(screen.getByRole('heading', { name: 'Stephen Tee Wei Xin' })).toBeInTheDocument()
    act(() => { fireEvent.click(screen.getByRole('button', { name: 'source' })) })
    expect(screen.getAllByText('\\begin').length).toBeGreaterThan(5)
    expect(screen.queryByRole('heading', { name: 'Stephen Tee Wei Xin' })).toBeNull()
    act(() => { fireEvent.click(screen.getByRole('button', { name: 'drawing' })) })
    expect(screen.getByRole('heading', { name: 'Stephen Tee Wei Xin' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /PDF/ })).toHaveAttribute('href', '/r.pdf')
  })
})
