import type { Metadata } from 'next'
import { pageMeta } from '@/seo/meta'
import { EducationPage } from '@/education/EducationPage'
import { TopBar } from '@/ui/TopBar'
import s from '@/story/story.module.css'

export const metadata: Metadata = pageMeta({ path: '/education', title: 'Education', description: 'Computer science, theology and statistics: what the rest of the building stands on.' })

export default function EducationRoom() {
  return (
    <>
      <TopBar room="Education" />
      <main id="main" className={s.main}>
        <EducationPage />
      </main>
    </>
  )
}
