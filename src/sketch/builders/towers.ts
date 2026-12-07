import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeOut } from '../progress'

export type TowerSet = { group: Group; x: number; z: number; h: number }[]

/** `count` towers in a gentle arc; shared by `towers` and `bridge`. */
export function buildTowers(root: Group, count: number, rand: () => number, siloed: boolean): TowerSet {
  return Array.from({ length: count }, (_, i) => {
    const h = 2.4 + rand() * 3.2, x = -8.4 + (i * 16.8) / Math.max(1, count - 1), z = Math.sin((i / Math.max(1, count - 1)) * Math.PI) * -1.6
    const group = new Group(); group.position.set(x, 0, z); root.add(group)
    if (siloed) group.add(sketchBox(1.5, 0.12, 1.5, { rand }))
    const t = sketchBox(0.95, h, 0.95, { rand }); t.position.y = siloed ? 0.12 : 0; group.add(t)
    group.scale.y = 0.001
    return { group, x, z, h }
  })
}

export const riseTowers = (set: TowerSet, p: number) =>
  set.forEach((o, i) => { o.group.scale.y = Math.max(0.001, easeOut(clamp(p * 1.6 - i * 0.04))) })

export const towers: Builder = (root, { count = 12, siloed = true }, rand) => {
  const set = buildTowers(root, count, rand, siloed)
  const tallest = [...set].sort((a, b) => b.h - a.h)[0]
  return {
    update(p, t) { root.rotation.y = -0.35 + Math.sin(t * 0.15) * 0.08; riseTowers(set, p) },
    anchors: { tallest: () => new Vector3(tallest.x, tallest.h * tallest.group.scale.y + 0.2, tallest.z) },
    lookY: 2.2,
  }
}
