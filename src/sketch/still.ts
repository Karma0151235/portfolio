/**
 * Whether a 3D scene can skip drawing this frame: give it every number that decides the picture (springs, rotation,
 * pointer, canvas size, theme). Once they have held still for two frames in a row (so the settled state is on screen)
 * it says skip, until any of them moves again. A scene at rest then costs nothing, frame after frame.
 */
export function stillness(eps = 1e-5) {
  let last: number[] = [], same = 0
  return (vals: number[]): boolean => {
    const held = vals.length === last.length && vals.every((v, i) => Math.abs(v - last[i]) <= eps)
    last = vals
    same = held ? same + 1 : 0
    return same >= 2
  }
}
