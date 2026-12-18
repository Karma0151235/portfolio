import {
  AlwaysDepth, AlwaysStencilFunc, DataTexture, EqualStencilFunc, LinearFilter, Mesh, NoBlending, OrthographicCamera,
  PlaneGeometry, RedFormat, ReplaceStencilOp, Scene, ShaderMaterial, UnsignedByteType,
  type Camera, type Material, type Object3D, type WebGLRenderer,
} from 'three'
import { inkLive } from '@/theme/inkLive'
import { theme, type Theme } from '@/ui/theme'

/**
 * Draw a 3D scene through the dark-mode ink: the theme it is going to inside the ink, the one it is leaving outside,
 * split pixel by pixel along the ink's edge, so the drawing really switches the moment the ink touches it (a colour
 * lens over a render looks nothing like the other theme's render). Under the page's own text the old theme stays, for
 * the lens recolours that part (theme/inkMap.ts).
 *
 * Each frame of ink: the scene in the new theme, as usual; then a full-screen pass marks every pixel outside the ink
 * in the stencil and clears it (colour and depth); then the scene again, in the old theme, drawn only where marked.
 * Both renders go to the canvas the same way, so each half is exactly what that theme alone draws. The renderer needs
 * `stencil: true`. With no ink spreading it is one plain render.
 */
export function inkPass(renderer: WebGLRenderer) {
  let quad: Mesh<PlaneGeometry, ShaderMaterial> | null = null, tex: DataTexture | null = null, gen = -1
  const qs = new Scene(), qc = new OrthographicCamera()

  function mark(scene: Uint8Array, cols: number, rows: number) {
    if (!tex || tex.image.width !== cols || tex.image.height !== rows) {
      tex?.dispose()
      tex = new DataTexture(scene, cols, rows, RedFormat, UnsignedByteType)
      tex.magFilter = LinearFilter; tex.minFilter = LinearFilter; tex.unpackAlignment = 1; tex.generateMipmaps = false
    }
    tex.image.data = scene
    tex.needsUpdate = true
    if (!quad) {
      quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
        uniforms: { ink: { value: tex }, rect: { value: [0, 0, 1, 1] }, grid: { value: [8, 1, 1] } },
        vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.99999, 1.0); }',
        fragmentShader: `
          uniform sampler2D ink; uniform vec4 rect; uniform vec3 grid;
          void main() {
            // this pixel on the page, in css px; then its place on the ink's grid
            float x = rect.x + gl_FragCoord.x / rect.z, y = rect.y + (rect.w - gl_FragCoord.y) / rect.z;
            if (texture2D(ink, vec2((x / grid.x + 0.5) / grid.y, (y / grid.x + 0.5) / grid.z)).r >= 0.5) discard;
            gl_FragColor = vec4(0.0);
          }`,
        blending: NoBlending, depthTest: true, depthFunc: AlwaysDepth, depthWrite: true,
        stencilWrite: true, stencilFunc: AlwaysStencilFunc, stencilRef: 1, stencilZPass: ReplaceStencilOp,
      }))
      quad.frustumCulled = false
      qs.add(quad)
    }
    quad.material.uniforms.ink.value = tex
  }

  const materials = (root: Object3D) => {
    const out: Material[] = []
    root.traverse((o) => { const m = (o as Mesh).material; if (m) out.push(...(Array.isArray(m) ? m : [m])) })
    return out
  }
  const only = (ms: Material[], on: boolean) => {
    for (const m of ms) { m.stencilWrite = on; m.stencilFunc = on ? EqualStencilFunc : AlwaysStencilFunc; m.stencilRef = on ? 1 : 0 }
  }

  // build and compile the split's own shader now, so its first use (the click) costs nothing
  mark(new Uint8Array(1), 1, 1)
  try { renderer.compile(qs, qc) } catch {}

  return {
    /**
     * Render `scene` into `canvas` (the renderer's own, or a shared one); `paint(t)` puts the scene in theme t, and
     * should be cheap when it is already there. `now` is the frame's requestAnimationFrame time.
     */
    draw(scene: Object3D, cam: Camera, canvas: HTMLCanvasElement, paint: (t: Theme) => void, now: number) {
      const L = inkLive()
      if (!L) { paint(theme.get()); renderer.render(scene, cam); return }
      L.at(now)
      const r = canvas.getBoundingClientRect()
      if (!L.reaches(r)) { paint(L.prev); renderer.render(scene, cam); return }
      paint(L.next)
      renderer.render(scene, cam)
      if (gen !== L.gen) { gen = L.gen; mark(L.scene, L.grid.cols, L.grid.rows) }
      const u = quad!.material.uniforms
      u.rect.value = [r.left, r.top, canvas.width / Math.max(1, r.width), canvas.height]
      u.grid.value = [L.grid.C, L.grid.cols, L.grid.rows]
      const auto = renderer.autoClear
      renderer.autoClear = false
      renderer.render(qs, qc)
      const ms = materials(scene)
      only(ms, true)
      paint(L.prev)
      renderer.render(scene, cam)
      only(ms, false)
      renderer.autoClear = auto
    },
    dispose() { tex?.dispose(); quad?.geometry.dispose(); quad?.material.dispose() },
  }
}
