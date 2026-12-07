export * from './types'
export { experience } from './experience'
export { work } from './work'
export { education } from './education'
export { repository } from './repository'
export { recognition } from './recognition'
export { site } from './site'

import { experience } from './experience'
import { work } from './work'
export const allStories = [...experience, ...work]
export const findStory = (kind: 'experience' | 'projects', slug: string) =>
  (kind === 'experience' ? experience : work).find((s) => s.slug === slug)
