/**
 * The industries the projects serve. Each project has exactly one, so each can own a colour:
 * a soft wash on its pillar in the Projects room and a dot on its chip. Vermilion stays reserved for outcomes.
 */
export const VERTICALS = {
  Finance: '#1F3FBF',
  'Public sector': '#2E7A57',
  'Consumer & retail': '#B07D1E',
  Education: '#8E3F86',
} as const
export type Vertical = keyof typeof VERTICALS
export const VERTICAL_NAMES = Object.keys(VERTICALS) as Vertical[]
