import type { Group, Vector3 } from 'three'
import type { BuilderName } from '@/content/types'
import { city } from './city'
import { stack } from './stack'
import { spineGate } from './spineGate'
import { towers } from './towers'
import { bridge } from './bridge'
import { pipeline } from './pipeline'
import { crowd } from './crowd'
import { scatter } from './scatter'
import { platform } from './platform'
import { gap } from './gap'
import { strata } from './strata'

export type BuiltFigure = {
  update(p: number, t: number): void
  /** named points in root-local space that labels can point at */
  anchors: Record<string, () => Vector3>
  /** y the camera looks at; defaults to 1.6 */
  lookY?: number
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Builder = (root: Group, params: any, rand: () => number) => BuiltFigure

export const BUILDERS: Record<BuilderName, Builder> = { city, stack, spineGate, towers, bridge, pipeline, crowd, scatter, platform, gap, strata }
