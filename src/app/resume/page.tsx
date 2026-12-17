import type { Metadata } from 'next'
import { pageMeta } from '@/seo/meta'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { RoomHeader } from '@/rooms/RoomHeader'
import { parseResume } from '@/resume/parse'
import { ResumeSheet } from '@/resume/ResumeSheet'
import { site } from '@/content'
import { TopBar } from '@/ui/TopBar'
import { JsonLd, profileLd } from '@/seo/jsonLd'
import room from '@/rooms/room.module.css'

export const metadata: Metadata = pageMeta({ path: '/resume', title: 'Résumé', description: 'Stephen Tee: education, experience, competitions and skills, on one sheet.' })

export default function ResumePage() {
  // read at build time: the sheet is set from the résumé's own source, so the page and the PDF never drift
  const blocks = parseResume(readFileSync(join(process.cwd(), 'src/resume/main.tex'), 'utf8'))
  return (
    <>
      <JsonLd items={[profileLd('/resume')]} />
      <TopBar room="Résumé" />
      <main id="main" className={room.main}>
        <RoomHeader index="the west door" title="Résumé" lede="Everything on one sheet. Turn it over to see how it is set." />
        <ResumeSheet blocks={blocks} pdf={site.resume ?? '/stephen-tee-resume.pdf'} />
      </main>
    </>
  )
}
