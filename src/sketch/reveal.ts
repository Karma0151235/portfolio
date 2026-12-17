import type { WebGLRenderer } from 'three'

/**
 * Keep a 3D canvas hidden until it has drawn once. A WebGL canvas that hasn't drawn yet is snapshotted by page
 * transitions as solid black, which showed as a dark flash while a page grew open.
 */
export function revealOnFirstFrame(r: WebGLRenderer) {
  const c = r.domElement, render = r.render.bind(r)
  c.style.visibility = 'hidden'
  r.render = (scene, cam) => { render(scene, cam); c.style.visibility = ''; r.render = render }
}
