import type { MetadataRoute } from 'next'
import { allStories } from '@/content'
import { site } from '@/content/site'

/** every room and story page; the hidden Repository is left for visitors to find */
export default function sitemap(): MetadataRoute.Sitemap {
  const rooms = ['', '/experience', '/projects', '/education', '/treasury', '/song-school', '/tracing-floor', '/lifting-yard', '/chess', '/almonry', '/drawings', '/contact', '/resume', '/privacy']
  return [
    ...rooms.map((path) => ({ url: `${site.url}${path}`, changeFrequency: 'monthly' as const, priority: path === '' ? 1 : 0.8 })),
    ...allStories.map((s) => ({ url: `${site.url}/${s.kind}/${s.slug}`, changeFrequency: 'yearly' as const, priority: 0.6 })),
  ]
}
