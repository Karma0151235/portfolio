import { describe, expect, it, vi } from 'vitest'
import { BufferGeometry, Line, LineBasicMaterial, Mesh, MeshLambertMaterial, Scene } from 'three'
import { release } from './release'

describe('release: a closing 3D scene lets go of its renderer', () => {
  it('unhooks the renderer from every material it drew, shared ones included, then frees the context', () => {
    const shared = new LineBasicMaterial(), own = new MeshLambertMaterial(), s = new Scene()
    s.add(new Line(new BufferGeometry(), shared), new Mesh(new BufferGeometry(), [own, shared]))
    const hooked: string[] = [] // what a WebGLRenderer does to each material it draws: a 'dispose' listener that holds it
    shared.addEventListener('dispose', () => hooked.push('shared')); own.addEventListener('dispose', () => hooked.push('own'))
    const r = { dispose: vi.fn(), forceContextLoss: vi.fn() }
    release(s, r)
    expect(hooked.sort()).toEqual(['own', 'shared'])
    expect(r.dispose).toHaveBeenCalled()
    expect(r.forceContextLoss).toHaveBeenCalled()
  })
  it('each material is released once, however many objects share it', () => {
    const m = new LineBasicMaterial(), s = new Scene(), seen = vi.fn()
    s.add(new Line(new BufferGeometry(), m), new Line(new BufferGeometry(), m))
    m.addEventListener('dispose', seen)
    release(s, { dispose() {}, forceContextLoss() {} })
    expect(seen).toHaveBeenCalledTimes(1)
  })
})
