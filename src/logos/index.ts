import { LOGO_DATA } from './data'
import { MADANI } from './madani'
import { MAP } from './map'
import type { LogoDef } from './types'

const ALL = { ...LOGO_DATA, ...MADANI, ...MAP }
export type LogoId = keyof typeof ALL
export const LOGOS: Record<LogoId, LogoDef> = ALL
export type { LogoDef }
