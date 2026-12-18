import type { Theme } from '@/ui/theme'

/**
 * What the ink does to a colour on its way to theme t: a colour matrix fitted to the two palettes by least squares,
 * with an offset, so the dark paper keeps its blue cast (a filter chain can only scale colours, which leaves
 * near-black a warm grey). Rows: R, G, B, A, each "r g b a offset", on sRGB values 0..1. The lens in Chrome is this
 * matrix as an SVG filter (theme/spread.ts); the dark logo colours are worked out from it (logos/darken.ts), so a logo
 * the ink has reached already shows its final colour.
 */
export const MATRIX: Record<Theme, string> = {
  dark: '0.1363 -0.666 -0.5153 0 1.0849  -0.6567 0.0945 -0.4158 0 1.0286  -0.7428 -0.4242 0.2662 0 0.9889  0 0 0 1 0',
  light: '0.1821 -0.566 -0.6872 0 1.0787  -0.7246 0.2205 -0.5319 0 1.0603  -0.7725 -0.7338 0.6221 0 1.0107  0 0 0 1 0',
}
