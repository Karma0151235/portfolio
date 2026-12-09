import { BELFRY_AT, Pendulum, belfry } from './belfry'
import { MeshLambertMaterial, LineBasicMaterial } from 'three'
import { NODES } from './walk'

const deg = (r: number) => (r * 180) / Math.PI

describe('the bell swings', () => {
  it('swings well out when struck and comes back to rest', () => {
    const p = new Pendulum()
    p.strike()
    let max = 0
    for (let t = 0; t < 6; t += 1 / 60) { p.step(1 / 60); max = Math.max(max, Math.abs(p.angle)) }
    expect(deg(max)).toBeGreaterThan(10)
    expect(Math.abs(deg(p.angle))).toBeLessThan(0.5)
  })

  it('swings a quarter as far with reduced motion', () => {
    const a = new Pendulum(), b = new Pendulum(true)
    a.strike(); b.strike()
    let ma = 0, mb = 0
    for (let t = 0; t < 2; t += 1 / 60) { a.step(1 / 60); b.step(1 / 60); ma = Math.max(ma, Math.abs(a.angle)); mb = Math.max(mb, Math.abs(b.angle)) }
    expect(mb / ma).toBeCloseTo(0.25, 1)
  })

  it('hangs by the west door, clear of the way in', () => {
    const [x, y] = BELFRY_AT
    expect(x).toBeLessThan(0) // outside the west wall
    expect(Math.abs(y - NODES.out[1])).toBeGreaterThan(4) // not on the path to the door
    const b = belfry(new MeshLambertMaterial(), () => new LineBasicMaterial())
    expect(b.hits.length).toBeGreaterThan(0)
    expect(b.bell.parent).toBeTruthy()
  })
})
