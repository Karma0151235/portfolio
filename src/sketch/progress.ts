export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** 0 when the figure's top reaches the bottom of the viewport; 1 by the time it is about mid-screen. */
export function computeProgress(top: number, height: number, viewportH: number): number {
  return clamp((viewportH - top) / (viewportH * 0.45 + height * 0.45))
}
