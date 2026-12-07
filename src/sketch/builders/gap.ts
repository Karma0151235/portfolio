import { Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeInOut, easeOut } from '../progress'

/** Two buildings with a gap between them; `closed` slides a vermilion bridge across it. `vertical` compares two heights instead (plan vs actual). */
export const gap: Builder = (root, { closed = false, vertical = false }, rand) => {
  const a = sketchBox(2.6, vertical ? 5.2 : 3.4, 2.6, { rand }), b = sketchBox(2.6, vertical ? 3.1 : 2.6, 2.6, { rand, red: vertical })
  a.position.set(-4.2, 0, 0); b.position.set(4.2, 0, 0); a.scale.y = b.scale.y = 0.001; root.add(a, b)
  const marks = Array.from({ length: 5 }, (_, i) => {
    const m = sketchBox(0.08, 0.5, 0.08, { rand, red: true }); m.position.set(-2.4 + i * 1.2, 0, 1.6); m.scale.y = 0.001; root.add(m); return m
  })
  const deck = sketchBox(5.8, 0.25, 1.1, { rand, red: true }); deck.position.set(0, 2.2, 0); deck.scale.set(0.001, 1, 1); root.add(deck)
  return {
    update(p, t) {
      root.rotation.y = -0.5 + Math.sin(t * 0.16) * 0.08
      a.scale.y = Math.max(0.001, easeOut(clamp(p * 1.8))); b.scale.y = Math.max(0.001, easeOut(clamp(p * 1.8 - 0.15)))
      marks.forEach((m, i) => { m.scale.y = Math.max(0.001, easeOut(clamp(p * 2 - 0.6 - i * 0.05))) })
      deck.visible = closed
      deck.scale.x = Math.max(0.001, closed ? easeInOut(clamp(p * 2 - 0.9)) : 0.001)
    },
    anchors: { gap: () => new Vector3(0, vertical ? 3.1 : 2.4, 0) },
    lookY: 1.8,
  }
}
