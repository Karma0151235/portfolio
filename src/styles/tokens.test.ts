import { readFileSync } from 'node:fs'
import path from 'node:path'
import { tokens } from './tokens'

const css = readFileSync(path.resolve(__dirname, '../app/globals.css'), 'utf8')

describe('design tokens', () => {
  it('pins the spec colours', () => {
    expect(tokens.color.red).toBe('#B4361C')
    expect(tokens.color.ink).toBe('#1F3FBF')
    expect(tokens.color.paper).toBe('#FAFAF7')
    expect(tokens.color.floor).toBe('#EDF0F8')
  })
  it('exposes the same values as CSS variables', () => {
    expect(css).toContain('--red: #B4361C')
    expect(css).toContain('--ink: #1F3FBF')
    expect(css).toContain('--ease-ui: cubic-bezier(.23, 1, .32, 1)')
  })
})
