'use client'
import { useEffect } from 'react'
import { passThrough } from './through'

/** keeps every button working while a page transition plays (ui/through.ts) */
export function PassThrough() {
  useEffect(() => passThrough(), [])
  return null
}
