import type { Group, Vector3 } from 'three'
import type { BuilderName } from '@/content/types'

export type BuiltFigure = {
  update(p: number, t: number): void
  /** named points in root-local space that labels can point at */
  anchors: Record<string, () => Vector3>
  /** y the camera looks at; defaults to 1.6 */
  lookY?: number
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Builder = (root: Group, params: any, rand: () => number) => BuiltFigure

export const BUILDERS: Partial<Record<BuilderName, Builder>> = {}
