export function hasWebGL(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

let cached: boolean | undefined
/** for useSyncExternalStore: checked once per page load (making a context is not free); null on the server */
export const webGLSnapshot = () => (cached ??= hasWebGL())
export const webGLServerSnapshot = () => null
export const subscribeNever = () => () => {}
