import type { Story } from '@/content/types'

/** Product-only extras (live viewer, system diagram). Filled in by the viewer task. */
export function ProductBlock({ story }: { story: Story }) {
  void story
  return null
}
