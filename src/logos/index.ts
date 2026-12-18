import { LOGO_DATA } from './data'
import { MADANI } from './madani'
import type { LogoDef } from './types'

const ALL = { ...LOGO_DATA, ...MADANI }
export type LogoId = keyof typeof ALL
export const LOGOS: Record<LogoId, LogoDef> = ALL
export type { LogoDef }
