import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeOut } from '../progress'
import { person, riser, sway } from './parts'

/**
 * Gathering before judgement: three far-apart source piles (filings, news, numbers), an analyst at a desk in front,
 * sheets ferried one at a time. The judgement block only appears once the gathering ends.
 */
export const sources: Builder = (root, { trips = 10 }, rand) => {
  const spots: [string, number, number][] = [['filings', -6, -2.6], ['news', 0, -3.6], ['numbers', 6, -2.6]]
  const piles = spots.map(([kind, x, z]) => {
    const g = new Group(); g.position.set(x, 0, z)
    if (kind === 'filings') for (let i = 0; i < 16; i++) { const s = sketchBox(1.2, 0.07, 0.9, { rand }); s.position.y = i * 0.08; s.rotation.y = (rand() - 0.5) * 0.3; g.add(s) }
    if (kind === 'news') for (let i = 0; i < 7; i++) { const s = sketchBox(1.4, 0.05, 1, { rand }); s.position.set((rand() - 0.5) * 1.2, i * 0.06, (rand() - 0.5) * 0.8); s.rotation.y = rand() * 2; g.add(s) }
    if (kind === 'numbers') for (let i = 0; i < 6; i++) { const b = sketchBox(0.3, 0.4 + rand() * 1.4, 0.3, { rand }); b.position.set(-0.9 + i * 0.36, 0, 0); g.add(b) }
    root.add(g); return g
  })
  const desk = sketchBox(2.2, 0.85, 1, { rand }); desk.position.set(0, 0, 2.6); root.add(desk)
  const who = person(rand); who.position.set(0, 0, 3.5); who.rotation.y = Math.PI; root.add(who)
  const inbox = new Group(); inbox.position.set(-0.5, 0.86, 2.6); root.add(inbox)
  const done = Array.from({ length: trips }, (_, i) => { const s = sketchBox(0.6, 0.05, 0.45, { rand }); s.position.y = i * 0.06; s.visible = false; inbox.add(s); return s })
  const carry = sketchBox(0.6, 0.05, 0.45, { rand }); root.add(carry)
  const judge = sketchBox(0.7, 0.7, 0.7, { rand, red: true }); judge.position.set(0.6, 0.86, 2.6); root.add(judge)
  const grow = riser([...piles, desk, who], 0, 0.4)
  return {
    update(p, t) {
      sway(root, -0.3, t, 0.06); grow(p)
      const g = clamp((p - 0.3) / 0.55) * trips, n = Math.floor(g), f = g - n
      done.forEach((s, i) => { s.visible = i < n })
      const src = piles[n % 3].position, dst = new Vector3(-0.5, 0.9 + n * 0.06, 2.6)
      carry.visible = n < trips && p > 0.3
      carry.position.set(src.x + (dst.x - src.x) * f, 1.2 + Math.sin(f * Math.PI) * 1.2, src.z + (dst.z - src.z) * f)
      judge.scale.setScalar(Math.max(0.001, easeOut(clamp((p - 0.88) / 0.12))))
    },
    anchors: {
      filings: () => new Vector3(-6, 1.3, -2.6), news: () => new Vector3(0, 0.5, -3.6), numbers: () => new Vector3(6, 1.6, -2.6),
      desk: () => new Vector3(0, 0.9, 2.6), judgement: () => new Vector3(0.6, 1.5, 2.6),
    },
    lookY: 0.9,
  }
}
