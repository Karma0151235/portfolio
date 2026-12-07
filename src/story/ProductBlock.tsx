import type { Story } from '@/content/types'
import { ProductViewer } from './ProductViewer'
import { SystemDiagram } from './SystemDiagram'

/** Product-only extras: the thing itself, then how it works. */
export function ProductBlock({ story }: { story: Story }) {
  return (
    <>
      {story.media && <ProductViewer media={story.media} title={story.title} />}
      {story.system && <SystemDiagram stations={story.system} />}
    </>
  )
}
