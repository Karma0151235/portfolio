import { LOGO_DATA } from './data'
import type { LogoDef } from './types'

export type LogoId = keyof typeof LOGO_DATA
export const LOGOS: Record<LogoId, LogoDef> = LOGO_DATA
export type { LogoDef }
