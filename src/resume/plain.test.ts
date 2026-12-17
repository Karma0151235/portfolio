import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseResume } from './parse'
import { resumeText } from './plain'

describe('the résumé as plain text', () => {
  const txt = resumeText(parseResume(readFileSync(join(process.cwd(), 'src/resume/main.tex'), 'utf8')), 'https://example.test')

  it('carries every section and the name, with no TeX left in it', () => {
    expect(txt.startsWith('STEPHEN TEE WEI XIN\n')).toBe(true)
    for (const s of ['EDUCATION', 'PROFESSIONAL EXPERIENCE', 'SKILLS']) expect(txt).toContain(`\n${s}\n`)
    expect(txt).toContain('Portfolio: https://example.test')
    expect(txt).not.toMatch(/\\[a-z]+|[{}]/)
  })

  it('keeps each role with its dates and bullets', () => {
    expect(txt).toMatch(/AmBank Berhad \| Apr 2026 – Aug 2026\n- Architected/)
  })
})
