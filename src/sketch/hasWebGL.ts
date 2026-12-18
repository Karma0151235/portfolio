/**
 * Whether to try 3D at all. This only asks whether the browser knows WebGL: making a context to find out costs as much
 * as the real renderer's (about a second on a slow phone), and that context was then kept, so every 3D page paid twice.
 * When the real renderer can't start after all (a blocklisted GPU), its caller reports it with webGLFailed() and
 * everything reading the snapshot falls back to its flat version.
 */
let failed = false
const subs = new Set<() => void>()

export function hasWebGL(): boolean {
  if (typeof window === 'undefined') return false
  return !failed && ('WebGL2RenderingContext' in window || 'WebGLRenderingContext' in window)
}

/** the renderer couldn't start: show the flat versions from now on */
export function webGLFailed() {
  if (failed) return
  failed = true
  subs.forEach((f) => f())
}

/** for useSyncExternalStore: re-read only if a renderer fails; null on the server */
export const webGLSnapshot = hasWebGL
export const webGLServerSnapshot = () => null
export const subscribeWebGL = (cb: () => void) => { subs.add(cb); return () => { subs.delete(cb) } }
export const subscribeNever = () => () => {}
