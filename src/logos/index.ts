import { LOGO_DATA } from './data'
import { SEALS } from './seals'
import type { LogoDef } from './types'

const ALL = { ...LOGO_DATA, ...SEALS }
export type LogoId = keyof typeof ALL
export const LOGOS: Record<LogoId, LogoDef> = ALL
export type { LogoDef }
