import type { Theme } from '@/ui/theme'

/** a box on the screen, in css px */
export type Box = { left: number; top: number; right: number; bottom: number }

/**
 * The ink as it spreads, for the 3D drawings, which stay live through it: each draws the theme it is leaving outside
 * the ink and the one it is going to inside, split pixel by pixel (sketch/inkPass.ts). Null when no ink is spreading.
 */
export type InkLive = {
  prev: Theme
  next: Theme
  /** bring the ink up to the frame at `now`; whoever asks first in a frame (the spread or a drawing) does the work */
  at(now: number): void
  /** the ink has reached into the box */
  reaches(b: Box): boolean
  /** one byte per grid point, row by row: ≥ 128 inside the ink, softened across its edge */
  scene: Uint8Array
  grid: { C: number; cols: number; rows: number }
  /** goes up with every new frame of ink */
  gen: number
}

let live: InkLive | null = null
export const inkLive = () => live
export const setInkLive = (l: InkLive | null) => { live = l }
