import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeOut } from '../progress'
import { beam, person } from './parts'

type Anchors = Record<string, () => Vector3>

const grow = (g: Group, p: number) => { g.scale.y = Math.max(0.001, easeOut(clamp(p))) }

/**
 * What is missing between two things.
 * Default (a call and a hospital): the caller's mast on the left, the hospital with its red cross on the right, and the
 * road between them broken in the middle, where vermilion marks stand for the minute that is lost.
 * `vertical` (plan versus actual): two bars side by side on one baseline, the plan taller; a vermilion bracket measures
 * the miss between their tops, and two people at its foot argue about why.
 */
export const gap: Builder = (root, { vertical = false }, rand) => {
  const parts: Group[] = []
  const add = (g: Group) => { g.scale.y = 0.001; root.add(g); parts.push(g); return g }
  let anchor = new Vector3()

  if (vertical) {
    // the row runs across the screen (π/4 turns the x axis square to this camera)
    const plan = new Group(); plan.add(sketchBox(2, 5.2, 2, { rand })); plan.position.set(-1.6, 0, 0)
    const actual = new Group(); actual.add(sketchBox(2, 3, 2, { rand, red: true })); actual.position.set(1.6, 0, 0)
    add(plan); add(actual)
    // the bracket: from the actual's top up to the plan's, with a tick at each end
    const bracket = new Group(); bracket.position.set(1.6, 3, 1.15)
    bracket.add(sketchBox(0.1, 2.2, 0.1, { rand, red: true }))
    const t1 = sketchBox(0.8, 0.08, 0.1, { rand, red: true }); bracket.add(t1)
    const t2 = sketchBox(0.8, 0.08, 0.1, { rand, red: true }); t2.position.y = 2.15; bracket.add(t2)
    const guide = sketchBox(1.4, 0.05, 0.05, { rand }); guide.position.set(-0.75, 2.17, -0.05); bracket.add(guide)
    add(bracket)
    // two people facing each other: nobody agrees
    const a = person(rand, false, 1.1); a.position.set(-0.6, 0, 2.6); a.rotation.y = Math.PI / 2
    const b = person(rand, false, 1.1); b.position.set(0.6, 0, 2.6); b.rotation.y = -Math.PI / 2
    add(a); add(b)
    anchor = new Vector3(1.6, 4.1, 1.15)
    return {
      update(p, t) {
        root.rotation.y = Math.PI / 4 + Math.sin(t * 0.16) * 0.06
        grow(plan, p * 1.8); grow(actual, p * 1.8 - 0.2); grow(bracket, p * 2 - 0.8); grow(a, p * 2 - 1); grow(b, p * 2 - 1.05)
      },
      anchors: { gap: () => anchor.clone(), plan: () => new Vector3(-1.6, 5.2, 0), actual: () => new Vector3(1.6, 3, 0) } as Anchors,
      lookY: 2.4,
    }
  }

  // the caller: a house and its phone mast
  const call = new Group(); call.position.set(-6, 0, 0)
  call.add(sketchBox(1.8, 1.4, 1.6, { rand }))
  const mast = sketchBox(0.12, 2.4, 0.12, { rand }); mast.position.set(0.5, 1.4, 0); call.add(mast)
  // the hospital: a wider block with a red cross on the roof
  const hosp = new Group(); hosp.position.set(6, 0, 0)
  hosp.add(sketchBox(3.2, 2.6, 2.4, { rand }))
  const c1 = sketchBox(1.2, 0.12, 0.36, { rand, red: true }); c1.position.y = 2.62; hosp.add(c1)
  const c2 = sketchBox(0.36, 0.12, 1.2, { rand, red: true }); c2.position.y = 2.62; hosp.add(c2)
  add(call); add(hosp)
  // the road, with its middle missing
  const roadA = beam([-4.9, 0], [-1.6, 0], rand, { w: 1, h: 0.06 }), roadB = beam([1.6, 0], [4.3, 0], rand, { w: 1, h: 0.06 })
  add(roadA); add(roadB)
  const marks = [-1, -0.33, 0.33, 1].map((x) => { const m = sketchBox(0.14, 1.1, 0.14, { rand, red: true }); m.position.set(x, 0, 0); return add(m) })
  anchor = new Vector3(0, 0.9, 0)
  return {
    update(p, t) {
      root.rotation.y = Math.PI / 4 + Math.sin(t * 0.16) * 0.06
      grow(call, p * 1.8); grow(hosp, p * 1.8 - 0.15); grow(roadA, p * 2 - 0.3); grow(roadB, p * 2 - 0.4)
      marks.forEach((m, i) => grow(m, p * 2.2 - 1 - i * 0.08))
    },
    anchors: { gap: () => anchor.clone(), call: () => new Vector3(-6, 1.6, 0), hospital: () => new Vector3(6, 2.7, 0) } as Anchors,
    lookY: 1.2,
  }
}
