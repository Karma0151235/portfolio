import type { Log } from './types'
import data from './log.json'

export const LOG = data as unknown as Log

export const day = (d: string, month: 'long' | 'short' = 'long') =>
  new Date(`${d}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month, year: 'numeric' })
export const monthOf = (m: string) => new Date(`${m}-15T12:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
