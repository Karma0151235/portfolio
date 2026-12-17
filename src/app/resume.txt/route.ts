import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { site } from '@/content'
import { parseResume } from '@/resume/parse'
import { resumeText } from '@/resume/plain'

// built once, with the site: the résumé's .tex is the single source for the page, the PDF and this text
export const dynamic = 'force-static'

export function GET() {
  const blocks = parseResume(readFileSync(join(process.cwd(), 'src/resume/main.tex'), 'utf8'))
  return new Response(resumeText(blocks, site.url), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
