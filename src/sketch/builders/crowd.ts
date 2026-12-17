import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeOut } from '../progress'

type Anchors = Record<string, () => Vector3>

const person = (rand: () => number, red = false) => {
  const g = new Group()
  g.add(sketchBox(0.34, 0.75, 0.26, { rand, red }))
  const head = sketchBox(0.24, 0.24, 0.24, { rand, red }); head.position.y = 0.82; g.add(head)
  return g
}

/**
 * People: `grouped` stand inside a shared structure; `solo` is one person beside a stack of sheets.
 * `rooms`: that many small rooms side by side, each with `per` people round a table (live rooms, played together).
 */
export const crowd: Builder = (root, { count = 24, grouped = true, solo = false, rooms = 0, per = 4 }, rand) => {
  const parts: Group[] = []
  const add = (g: Group) => { g.scale.y = 0.001; root.add(g); parts.push(g); return g }
  if (rooms) {
    const W = 4.2, D = 3.6, gapX = 1.4
    const centres = Array.from({ length: rooms }, (_, r) => (r - (rooms - 1) / 2) * (W + gapX))
    centres.forEach((cx, r) => {
      const room = new Group(); room.position.set(cx, 0, 0)
      ;[[0, -D / 2, W, 0.16], [0, D / 2, W, 0.16], [-W / 2, 0, 0.16, D], [W / 2, 0, 0.16, D]].forEach(([x, z, ww, dd]) => {
        const wall = sketchBox(ww, 0.9, dd, { rand, red: r === 0 }); wall.position.set(x, 0, z); room.add(wall)
      })
      const table = sketchBox(1.4, 0.6, 1, { rand }); room.add(table)
      add(room)
      for (let i = 0; i < per; i++) {
        const a = (i / per) * Math.PI * 2 + 0.4, who = person(rand)
        who.position.set(cx + Math.cos(a) * 1.25, 0, Math.sin(a) * 1.05); who.rotation.y = -a - Math.PI / 2
        add(who)
      }
    })
    return {
      update(p: number, t: number) {
        root.rotation.y = Math.PI / 4 + Math.sin(t * 0.16) * 0.06
        parts.forEach((g, i) => { g.scale.y = Math.max(0.001, easeOut(clamp(p * 1.7 - i * (0.5 / parts.length)))) })
      },
      anchors: { inside: () => new Vector3(centres[0], 1.2, 0), other: () => new Vector3(centres[rooms - 1], 1.2, 0) } as Anchors,
      lookY: 0.6,
    }
  }
  if (grouped) {
    const room = new Group()
    const w = 8, d = 5.4
    ;[[0, -d / 2, w, 0.2], [0, d / 2, w, 0.2], [-w / 2, 0, 0.2, d], [w / 2, 0, 0.2, d]].forEach(([x, z, ww, dd]) => {
      const wall = sketchBox(ww, 1.1, dd, { rand, red: true }); wall.position.set(x, 0, z); room.add(wall)
    })
    add(room)
  }
  const cols = Math.ceil(Math.sqrt(count * 1.5))
  for (let i = 0; i < count; i++) {
    const p = person(rand)
    if (solo) p.position.set(-0.6, 0, 0)
    else if (grouped) p.position.set(-3.3 + (i % cols) * (6.6 / Math.max(1, cols - 1)), 0, -2 + Math.floor(i / cols) * 0.9)
    else p.position.set((rand() - 0.5) * 12, 0, (rand() - 0.5) * 7)
    p.rotation.y = rand() * Math.PI
    add(p)
  }
  if (solo) for (let i = 0; i < 14; i++) { const s = sketchBox(1.4, 0.06, 1, { rand }); s.position.set(1.1 + (rand() - 0.5) * 0.15, i * 0.08, (rand() - 0.5) * 0.15); add(s) }
  return {
    update(p, t) {
      root.rotation.y = -0.5 + Math.sin(t * 0.16) * 0.1
      parts.forEach((g, i) => { g.scale.y = Math.max(0.001, easeOut(clamp(p * 1.7 - i * (0.5 / parts.length)))) })
    },
    anchors: { inside: () => new Vector3(0, 1.3, 0), outside: () => new Vector3(-5.5, 0.4, 3.2) } as Anchors,
    lookY: 0.8,
  }
}
