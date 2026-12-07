import { Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeOut } from '../progress'

/** A portfolio as a city: `count` blocks on a plate, `flagships` tall ones in vermilion. */
export const city: Builder = (root, { count = 50, flagships = 10 }, rand) => {
  const cols = 10, rows = Math.ceil(count / cols)
  root.add(sketchBox(17.5, 0.18, rows * 1.8 + 0.5, { rand }))
  const flag = new Set<number>()
  while (flag.size < Math.min(flagships, count)) flag.add(Math.floor(rand() * count))
  const blocks = Array.from({ length: count }, (_, i) => {
    const isF = flag.has(i), h = isF ? 3 + rand() * 2.6 : 0.45 + rand() * 1.2
    const b = sketchBox(1.15, h, 1.15, { rand, red: isF })
    b.position.set(-7.6 + (i % cols) * 1.7, 0.18, -((rows - 1) * 1.8) / 2 + Math.floor(i / cols) * 1.8)
    b.scale.y = 0.001; root.add(b)
    return { b, isF, h, i }
  })
  const tallest = blocks.filter((x) => x.isF).sort((a, b) => b.h - a.h)[0] ?? blocks[0]
  return {
    update(p, t) {
      root.rotation.y = -0.55 + Math.sin(t * 0.18) * 0.12
      for (const o of blocks) o.b.scale.y = Math.max(0.001, easeOut(clamp(p * 1.7 - o.i * 0.014 - (o.isF ? 0.25 : 0))))
    },
    anchors: {
      corner: () => new Vector3(-8.7, 0.2, (rows * 1.8) / 2 + 0.2),
      flagship: () => new Vector3(tallest.b.position.x, 0.18 + tallest.h * tallest.b.scale.y + 0.3, tallest.b.position.z),
    },
  }
}
