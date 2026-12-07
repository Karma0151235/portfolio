import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { person, riser, sway } from './parts'

/**
 * Teams at their desks, each cluster stacking its paperwork its own way (`solo`: one student and a tall stack of past papers).
 */
export const desks: Builder = (root, { count = 50, teams = 6, solo = false, pile = 18 }, rand) => {
  const parts: Group[] = []
  let tallest = new Vector3(), cluster = new Vector3()
  const desk = (x: number, z: number, rot: number, sheets: number, red = false) => {
    const g = new Group(); g.position.set(x, 0, z); g.rotation.y = rot
    const top = sketchBox(1.1, 0.08, 0.6, { rand }); top.position.y = 0.7; g.add(top)
    ;[[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]].forEach(([a, b]) => { const l = sketchBox(0.06, 0.7, 0.06, { rand }); l.position.set(a, 0, b); g.add(l) })
    const who = person(rand, false, 0.9); who.position.set(0, 0, 0.75); who.rotation.y = Math.PI; g.add(who)
    for (let i = 0; i < sheets; i++) {
      const s = sketchBox(0.42, 0.05, 0.32, { rand, red: red && i === sheets - 1 }); s.position.set(0.2 + (rand() - 0.5) * 0.06, 0.78 + i * 0.06, (rand() - 0.5) * 0.06); s.rotation.y = (rand() - 0.5) * 0.4; g.add(s)
    }
    root.add(g); parts.push(g)
    return new Vector3(x, 0.8 + sheets * 0.06, z)
  }
  if (solo) {
    tallest = desk(0, 0, 0.2, pile); cluster = new Vector3(0, 1, 0.8)
  } else {
    const per = Math.ceil(count / teams)
    for (let t = 0; t < teams; t++) {
      const a = (t / teams) * Math.PI * 2, cx = Math.cos(a) * 7.4, cz = Math.sin(a) * 4.6, rot = rand() * Math.PI
      const style = t % 3 // each team keeps its paper its own way: tall piles, many short piles, or none on some desks
      for (let i = 0; i < Math.min(per, 6); i++) {
        const ox = ((i % 3) - 1) * 1.25, oz = (Math.floor(i / 3) - 0.5) * 1.6
        const x = cx + ox * Math.cos(rot) - oz * Math.sin(rot), z = cz + ox * Math.sin(rot) + oz * Math.cos(rot)
        const sheets = style === 0 ? 6 + Math.floor(rand() * 6) : style === 1 ? 2 + Math.floor(rand() * 2) : i % 2 ? 0 : 9
        const top = desk(x, z, rot, sheets)
        if (top.y > tallest.y) tallest = top
      }
      if (t === 3) cluster = new Vector3(cx, 1, cz)
    }
  }
  const grow = riser(parts, 0, 0.9)
  return {
    update(p, t) { sway(root, -0.4, t); grow(p) },
    anchors: { cluster: () => cluster.clone(), pile: () => tallest.clone(), desk: () => new Vector3(0, 0.8, 0) },
    lookY: solo ? 1 : 0.8,
  }
}
