import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeInOut } from '../progress'
import { beam, riser, sway } from './parts'

/**
 * The call, the road, the hospital. The ambulance is still on the road when the pre-alert (vermilion, overhead) lands
 * at the hospital, so the hospital knows before the ambulance arrives.
 */
export const route: Builder = (root, _p, rand) => {
  const call = new Group(); call.position.set(-6.5, 0, 1.5)
  call.add(sketchBox(1.6, 1.4, 1.4, { rand }))
  const mast = sketchBox(0.12, 2.6, 0.12, { rand }); mast.position.set(0.4, 1.4, 0); call.add(mast)
  const hosp = new Group(); hosp.position.set(6.2, 0, -1.6)
  hosp.add(sketchBox(3, 2.4, 2.2, { rand }))
  const c1 = sketchBox(1.1, 0.12, 0.34, { rand, red: true }); c1.position.y = 2.42; hosp.add(c1)
  const c2 = sketchBox(0.34, 0.12, 1.1, { rand, red: true }); c2.position.y = 2.42; hosp.add(c2)
  const pts: [number, number][] = [[-5.2, 1.5], [-1, 1.5], [1.4, -0.6], [4.6, -0.6]]
  const road = pts.slice(0, -1).map((a, i) => beam(a, pts[i + 1], rand, { w: 1, h: 0.05 }))
  road.forEach((r) => root.add(r)); root.add(call, hosp)
  const amb = sketchBox(0.9, 0.55, 0.5, { rand }); root.add(amb)
  const pulses = Array.from({ length: 6 }, () => { const b = sketchBox(0.32, 0.12, 0.32, { rand, red: true }); root.add(b); return b })
  const along = (u: number) => {
    const segs = pts.slice(0, -1).map((a, i) => Math.hypot(pts[i + 1][0] - a[0], pts[i + 1][1] - a[1])), tot = segs.reduce((s, x) => s + x)
    let d = u * tot
    for (let i = 0; i < segs.length; i++) { if (d <= segs[i] || i === segs.length - 1) { const f = Math.min(1, d / segs[i]); return new Vector3(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, 0.05, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f) } d -= segs[i] }
    return new Vector3()
  }
  const grow = riser([call, ...road, hosp], 0, 0.4)
  const A = new Vector3(-6.1, 4, 1.5), B = new Vector3(6.2, 2.6, -1.6)
  return {
    update(p, t) {
      sway(root, -0.3, t, 0.05); grow(p)
      const go = clamp((p - 0.35) / 0.65)
      const pos = along(easeInOut(go) * 0.72); amb.position.copy(pos)
      const seg = pos.clone().sub(along(Math.max(0, easeInOut(go) * 0.72 - 0.01))); if (seg.lengthSq() > 1e-6) amb.rotation.y = -Math.atan2(seg.z, seg.x)
      amb.visible = p > 0.35
      pulses.forEach((b, i) => {
        const u = clamp(go * 1.8 - i * 0.12), q = A.clone().lerp(B, u); q.y += Math.sin(u * Math.PI) * 1.6
        b.position.copy(q); b.visible = u > 0 && u < 1 || (u >= 1 && i === pulses.length - 1)
      })
    },
    anchors: {
      call: () => new Vector3(-6.5, 1.5, 1.5), hospital: () => new Vector3(6.2, 2.6, -1.6),
      ambulance: () => amb.position.clone().setY(0.6), alert: () => new Vector3(0, 5, 0),
    },
    lookY: 1.3,
  }
}
