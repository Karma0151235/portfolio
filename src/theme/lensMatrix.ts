import type { Theme } from '@/ui/theme'

/**
 * What the ink does to a colour on its way to theme t: a colour matrix fitted to the two palettes by least squares,
 * with an offset, so the dark paper keeps its blue cast (a filter chain can only scale colours, which leaves
 * near-black a warm grey). Rows: R, G, B, A, each "r g b a offset", on sRGB values 0..1. The lens in Chrome is this
 * matrix as an SVG filter (theme/spread.ts); the dark logo colours are worked out from it (logos/darken.ts), so a logo
 * the ink has reached already shows its final colour.
 */
export const MATRIX: Record<Theme, string> = {
  dark: '0.1918 -0.7515 -0.4731 0 1.075  -0.73 0.2219 -0.4743 0 1.041  -0.7642 -0.3819 0.2635 0 0.9906  0 0 0 1 0',
  light: '0.1886 -0.5778 -0.7049 0 1.1  -0.8498 0.4815 -0.6685 0 1.078  -0.6888 -0.9794 0.769 0 1.002  0 0 0 1 0',
}
