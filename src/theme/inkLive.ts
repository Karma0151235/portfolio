import type { Theme } from '@/ui/theme'
import type { Box, Grid } from './inkMap'

/**
 * The ink as it spreads, for the 3D drawings: they render both themes and split them along it (sketch/inkPass.ts).
 * Null when no ink is spreading.
 */
export type InkLive = {
  prev: Theme
  next: Theme
  /**
   * Bring the ink up to the frame at `now` (a requestAnimationFrame time). Whoever asks first in a frame, the spread
   * or a drawing, does the work, so a drawing rendered before the spread's own step still sees this frame's ink.
   */
  at(now: number): void
  /** the ink has reached into the box (viewport px) */
  reaches(b: Box): boolean
  /** one byte per grid point, row by row: ≥ 128 where the drawings show the new theme */
  scene: Uint8Array
  grid: Grid
  /** goes up with every new frame of ink */
  gen: number
}

let live: InkLive | null = null
export const inkLive = () => live
export const setInkLive = (l: InkLive | null) => { live = l }
