import type { Story } from '@/content/types'
import { ProductViewer } from './ProductViewer'
import { Architecture } from './Architecture'

/** Product-only extras: the thing itself, then how it is built. */
export function ProductBlock({ story }: { story: Story }) {
  return (
    <>
      {story.media && <ProductViewer media={story.media} title={story.title} />}
      {story.architecture && <Architecture arch={story.architecture} slug={story.slug} />}
    </>
  )
}
