import type { Metadata } from 'next'
import { Home } from '@/home/Home'
import { JsonLd, profileLd } from '@/seo/jsonLd'
import { buildIndex } from '@/verger/search'

// only the address: the preview (title, text, picture) is the layout's
export const metadata: Metadata = { alternates: { canonical: '/', types: { 'text/plain': '/resume.txt' } } }

export default function Page() {
  // the verger's index is built here, on the server, so the plan's script carries only the words it searches
  return <>
    <JsonLd items={[profileLd('/')]} />
    <Home verger={buildIndex()} />
  </>
}
