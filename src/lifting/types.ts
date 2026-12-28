import type { LiftKey } from '@/content/lifting'

/** kilograms, reps, kind (0 working, 1 warm-up, 2 drop set, 3 to failure), and seconds for a timed hold */
export type SetRow = [kg: number, reps: number, kind: number, seconds?: number]
export type Main = 's' | 'b' | 'd'
export type Session = {
  day: string
  /** training block and its code (block, week, day); none before the blocks began */
  m: number | null; c: string | null
  min: number
  /** working sets */
  n: number
  /** tonnes moved: all of it, then by lift */
  t: number; s: number; b: number; d: number
  pr: [Main, number][]
  x: [exercise: number, sets: SetRow[]][]
}
export type Sessions = { names: string[]; max: number[]; ses: Session[] }

export type Lift = { k: LiftKey; name: string; days: number; sets: number; top: [kg: number, reps: number, day: string]; m: [month: string, heaviest: number, estimate: number, sets: number, tonnes: number][] }
export type Block = { m: number; d: string; weeks: number; n: number; sets: number; bench: number; db: number; e: number }
export type Log = {
  sessions: number; weeks: number; span: number; rows: number
  lifts: Lift[]; blocks: Block[]
  sq: [day: string, kg: number, reps: number, on180: number][]
  dl: [day: string, kg: number, reps: number, estimate: number][]
}
