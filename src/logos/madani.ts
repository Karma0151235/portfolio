import type { LogoDef } from './types'

/**
 * Malaysia Madani, for the public-good work: the open hand of five towers (each with its stripe of the flag), the
 * crescent and the fourteen-point star, drawn as outlines on the official artwork's own 615 × 1024 sheet. Each part
 * keeps its colour: the hand navy, the stripes red, the crescent and star gold (a deeper gold than the flag's, so the
 * hairlines read on paper).
 */
export const MADANI = {
  madani: {
    name: 'Malaysia Madani',
    viewBox: '0 0 615 1024',
    colors: ['#0D1F73', '#E30613', '#E0A800'],
    paths: [
      // the hand
      'M7 325.6L123 266.5L123 170L237 106L237 70L374 1.5L374 148.7L491 89L491 392.7L605 334.5L605 780A306 306 0 0 1 7 780Z',
      // the five towers' panels, cut off by the palm
      'M46 349.4L123 308.9L123 508.3A304 304 0 0 0 46 593.5ZM159 196.2L237 151.4L237 454.9A304 304 0 0 0 159 484.9ZM268 92.8L345 48.5L345 449.5A304 304 0 0 0 268 449.4ZM374 195L451 151L451 483.8A304 304 0 0 0 374 454.7ZM491 435.4L567 393.6L567 595.1A304 304 0 0 0 491 509.8Z',
      // each panel's stripe
      'M82 330.5L82 545.5M195 175.5L195 468M304 72.1L304 447M410 174.4L410 465.3M527 415.6L527 542.3',
      // the crescent
      'M381.8 584.9A190.6 190.6 0 1 0 381.8 887.1A167.5 167.5 0 1 1 381.8 584.9Z',
      // the star
      'M393 609L404.6 678.3L445.1 620.9L425.4 688.3L486.8 654.2L439.9 706.4L510 702.3L445 729L510 755.7L439.9 751.6L486.8 803.8L425.4 769.7L445.1 837.1L404.6 779.7L393 849L381.4 779.7L340.9 837.1L360.6 769.7L299.2 803.8L346.1 751.6L276 755.7L341 729L276 702.3L346.1 706.4L299.2 654.2L360.6 688.3L340.9 620.9L381.4 678.3Z',
    ],
    tones: [0, 0, 1, 2, 2],
  },
} satisfies Record<string, LogoDef>
