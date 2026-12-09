/** The film's timeline: scenes laid end to end (overlapping by a crossfade), and the cursor drawn over them. */

export type Caption = { text: string; sub?: string; from: number; to: number }
export type Scene = { id: string; frames: number; caption?: Caption }
export type CursorPoint = { f: number; x: number; y: number; down?: boolean }

/** the frame each scene starts on, overlapping the one before by `crossfade` frames */
export function sceneStarts(scenes: Pick<Scene, 'frames'>[], crossfade = 0): number[] {
  const out: number[] = []
  let t = 0
  for (const s of scenes) { out.push(t); t += s.frames - crossfade }
  return out
}

export function totalFrames(scenes: Pick<Scene, 'frames'>[], crossfade: number): number {
  return scenes.reduce((n, s) => n + s.frames, 0) - crossfade * Math.max(0, scenes.length - 1)
}

/** where the cursor is on frame f, in a line between recorded points; null outside the track */
export function cursorAt(track: CursorPoint[], f: number): CursorPoint | null {
  if (!track.length || f < track[0].f || f > track[track.length - 1].f) return null
  let i = 0
  while (i < track.length - 1 && track[i + 1].f <= f) i++
  const a = track[i], b = track[i + 1]
  if (!b || a.f === f) return { ...a }
  const k = (f - a.f) / (b.f - a.f)
  return { f, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, down: a.down }
}

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** `frames` points from a to b, eased at both ends */
export function pathBetween(a: [number, number], b: [number, number], frames: number): [number, number][] {
  return Array.from({ length: frames }, (_, i) => {
    const k = easeInOut(frames === 1 ? 1 : i / (frames - 1))
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
  })
}
