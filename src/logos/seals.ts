import type { LogoDef } from './types'

/**
 * Our own seals for the public-sector projects, in place of a government crest (the Jata Negara is a protected
 * emblem). A ring names the work, never a ministry; the glyph in the middle says what kind of work it is.
 * Drawn on a 100 × 100 sheet; the glyph is in a ±8 box at the centre, scaled up when drawn.
 */
const seal = (name: string, color: string, text: string, glyph: string): LogoDef => ({
  name, viewBox: '0 0 100 100', colors: [color], paths: [], seal: { text, glyph },
})

export const SEALS = {
  'seal-health': seal('Emergency care', '#2E7A57', '999 · EMERGENCY · CARE · ', 'M-2.5 -7 h5 v4.5 h4.5 v5 h-4.5 v4.5 h-5 v-4.5 h-4.5 v-5 h4.5z'),
  'seal-works': seal('Public works', '#2E7A57', 'PUBLIC WORKS · OPEN DATA · ', 'M-8 4 h16 M-8 -3 h16 M-8 4 L-4 -3 L0 4 L4 -3 L8 4'),
  'seal-education': seal('Public education', '#8E3F86', 'SPM · REVISION · FOR ALL · ', 'M0 -5 C-3 -7 -6 -7 -8 -6 v11 c2 -1 5 -1 8 1 c3 -2 6 -2 8 -1 v-11 c-2 -1 -5 -1 -8 1z M0 -5 v11'),
} satisfies Record<string, LogoDef>
