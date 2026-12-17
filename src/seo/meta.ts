import type { Metadata } from 'next'

/** the site's preview picture (app/opengraph-image.tsx): a page that sets its own preview must name it again */
const IMAGE = { url: '/opengraph-image', width: 1200, height: 630, alt: 'Stephen Tee: from the business case to the build.' }

/**
 * A page's metadata with its canonical address and link preview filled in. Without the url, a link shared
 * from a story previews as the site in general; with it, the preview and the search result name that page.
 * The preview's title and text fall back to the page's own, so they are only passed to say something different.
 */
export function pageMeta({ path, title, description }: { path: string; title?: string; description: string }): Metadata {
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path, types: { 'text/plain': '/resume.txt' } },
    openGraph: { type: 'website', siteName: 'Stephen Tee', url: path, description, images: [IMAGE] },
  }
}
