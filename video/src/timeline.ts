/** The film's sums: where shots start, where the camera and cursor are, and how a number counts up. */
import type { CameraKey } from './edit'

export type CursorPoint = { f: number; x: number; y: number; down?: boolean }
/** something that happened while filming that the film can put a sound to */
export type Mark = { f: number; kind: 'click' | 'key' | 'swing' | 'strike' | 'dive' | 'answer' }

const clamp = (x: number) => Math.max(0, Math.min(1, x))
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
export const easeOut = (t: number) => 1 - (1 - t) ** 4
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)

/** the frame each shot starts on, laid end to end */
export function shotStarts(shots: { beats: number }[], beat: number): number[] {
  let t = 0
  return shots.map((s) => { const at = t; t += s.beats * beat; return at })
}
export const totalFrames = (shots: { beats: number }[], beat: number) => shots.reduce((n, s) => n + s.beats * beat, 0)

/** the camera on frame f: at rest on each key, easing between them; zoom moves in even ratios so it never lurches */
export function cameraAt(keys: CameraKey[], f: number): { x: number; y: number; z: number } {
  if (f <= keys[0].f) return keys[0]
  const last = keys[keys.length - 1]
  if (f >= last.f) return last
  const i = keys.findIndex((k) => k.f > f), a = keys[i - 1], b = keys[i]
  const k = smooth((f - a.f) / (b.f - a.f))
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z * (b.z / a.z) ** k }
}

/** the page's offset that puts the camera's point mid-frame, held so the frame never runs off the page */
export function framing(cam: { x: number; y: number; z: number }, w: number, h: number): { left: number; top: number } {
  const hold = (c: number, size: number) => Math.min(0, Math.max(size - size * cam.z, size / 2 - c * cam.z))
  return { left: hold(cam.x, w), top: hold(cam.y, h) }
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

/** a number counting up to its value, arriving (never overshooting) after `over` frames */
export const countAt = (value: number, f: number, over: number) => Math.round(value * easeOut(clamp(f / over)))

/** `frames` points from a to b, eased at both ends */
export function pathBetween(a: [number, number], b: [number, number], frames: number): [number, number][] {
  return Array.from({ length: frames }, (_, i) => {
    const k = easeInOut(frames === 1 ? 1 : i / (frames - 1))
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
  })
}
