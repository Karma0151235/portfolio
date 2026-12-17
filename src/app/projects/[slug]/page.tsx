import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { work } from '@/content'
import { StoryPage } from '@/story/StoryPage'
import { pageMeta } from '@/seo/meta'
import { JsonLd, storyLd } from '@/seo/jsonLd'

export const dynamicParams = false
export function generateStaticParams() { return work.map((s) => ({ slug: s.slug })) }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const s = work.find((x) => x.slug === slug)
  return s ? pageMeta({ path: `/projects/${s.slug}`, title: `${s.title}, ${s.org.split(' · ')[0]}`, description: `${s.lede.text} ${s.lede.highlight}` }) : {}
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const i = work.findIndex((x) => x.slug === slug)
  if (i < 0) notFound()
  return <>
    <JsonLd items={[storyLd(work[i])]} />
    <StoryPage story={work[i]} total={work.length} prev={work[i - 1]} next={work[i + 1]} />
  </>
}
