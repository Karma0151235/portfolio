import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { experience } from '@/content'
import { StoryPage } from '@/story/StoryPage'
import { pageMeta } from '@/seo/meta'
import { JsonLd, storyLd } from '@/seo/jsonLd'

export const dynamicParams = false
export function generateStaticParams() { return experience.map((s) => ({ slug: s.slug })) }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const s = experience.find((x) => x.slug === slug)
  return s ? pageMeta({ path: `/experience/${s.slug}`, title: `${s.title}, ${s.org.split(' · ')[0]}`, description: `${s.lede.text} ${s.lede.highlight}` }) : {}
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const i = experience.findIndex((x) => x.slug === slug)
  if (i < 0) notFound()
  return <>
    <JsonLd items={[storyLd(experience[i])]} />
    <StoryPage story={experience[i]} total={experience.length} prev={experience[i - 1]} next={experience[i + 1]} />
  </>
}
