import { Group, Vector3 } from 'three'
import type { Builder } from '.'
import { sketchBox } from '../sketchBox'
import { clamp, easeInOut, easeOut } from '../progress'
import { cone, cyl, riser, sway } from './parts'

/**
 * The Tracing Floor's three drawings: the site's own decisions. Each sets the generic thing (a list, a switch,
 * a slider) small on the left, and what it became on the right.
 */

/** A list of links, then the same links as a floor plan: rooms on a plan, a vermilion path walked into one, which rises. */
export const floorplan: Builder = (root, _p, rand) => {
  const list = Array.from({ length: 6 }, (_, i) => {
    const g = new Group(); g.position.set(-6.4, 0, -2.5 + i)
    g.add(sketchBox(2.8 - (i % 3) * 0.4, 0.08, 0.5, { rand })); root.add(g); return g
  })
  const ROOMS: [number, number, number, number][] = [[2.6, 0, 5.2, 1.6], [0.9, -1.7, 1.8, 1.4], [3.2, -1.7, 2.6, 1.4], [0.9, 1.7, 1.8, 1.4], [3.2, 1.7, 2.6, 1.4], [6.1, 0, 1.4, 3]]
  const PICK = 2
  const rooms = ROOMS.map(([x, z, w, d], i) => {
    const g = new Group(); g.position.set(x, 0, z)
    g.add(sketchBox(w, 0.45, d, { rand, red: i === PICK })); root.add(g); return g
  })
  // the path from the door, up the nave and into the chosen room
  const route = [new Vector3(-0.4, 0.5, 0), new Vector3(1.4, 0.5, 0), new Vector3(3.2, 0.5, 0), new Vector3(3.2, 0.5, -0.9), new Vector3(3.2, 0.5, -1.7)]
  const steps = Array.from({ length: 9 }, (_, i) => {
    const u = i / 8, seg = Math.min(route.length - 2, Math.floor(u * (route.length - 1))), f = u * (route.length - 1) - seg
    const b = sketchBox(0.2, 0.06, 0.2, { rand, red: true }); b.position.copy(route[seg].clone().lerp(route[seg + 1], f)); root.add(b); return b
  })
  const grow = riser([...list, ...rooms], 0, 0.5)
  return {
    update(p, t) {
      sway(root, -0.45, t, 0.05); grow(p)
      steps.forEach((s, i) => { s.visible = p > 0.5 + i * 0.03 })
      rooms[PICK].scale.y = Math.max(0.001, rooms[PICK].scale.y) * (1 + easeOut(clamp((p - 0.82) / 0.18)) * 3)
    },
    anchors: {
      list: () => new Vector3(-6.4, 0.2, -2.5), plan: () => new Vector3(6.1, 0.5, 1.5),
      room: () => new Vector3(3.2, 0.45 * (1 + 3) + 0.1, -1.7),
    },
    lookY: 0.8,
  }
}

/** An on/off switch flips, and a turntable rises beside it: platter, tonearm, a crate of records, the record turning. */
export const turntable: Builder = (root, _p, rand) => {
  const toggle = new Group(); toggle.position.set(-6.2, 0, 0.6)
  toggle.add(sketchBox(1.8, 0.3, 0.9, { rand }))
  const knob = sketchBox(0.7, 0.36, 0.7, { rand }); knob.position.y = 0.3; toggle.add(knob)
  const deck = new Group(); deck.position.set(1.8, 0, 0)
  deck.add(sketchBox(5.4, 0.6, 4, { rand }))
  const platter = cyl(1.55, 0.14, rand, false, 24); platter.position.set(-0.6, 0.6, 0.2); deck.add(platter)
  const record = new Group(); record.position.set(-0.6, 0.74, 0.2)
  record.add(cyl(1.4, 0.05, rand, true, 24))
  const mark = sketchBox(0.12, 0.03, 0.6, { rand, red: true }); mark.position.set(0, 0.05, 0.5); record.add(mark)
  deck.add(record)
  const post = cyl(0.22, 0.6, rand); post.position.set(1.8, 0.6, -1.3); deck.add(post)
  const arm = new Group(); arm.position.set(1.8, 1.15, -1.3); deck.add(arm)
  const rod = sketchBox(0.1, 0.1, 2.3, { rand }); rod.position.z = 1.15; arm.add(rod)
  // the crate beside the deck: sleeves on end
  const crate = new Group(); crate.position.set(-3.6, 0, 2.6)
  for (let i = 0; i < 5; i++) { const s = sketchBox(1.5, 1.5, 0.06, { rand }); s.position.set(0, 0, -0.6 + i * 0.3); s.rotation.x = -0.12; crate.add(s) }
  root.add(toggle, deck, crate)
  const grow = riser([toggle], 0, 0.2)
  const rise = riser([deck, crate], 0.25, 0.4)
  return {
    update(p, t) {
      sway(root, -0.4, t, 0.05); grow(p); rise(p)
      knob.position.x = -0.4 + easeInOut(clamp((p - 0.15) / 0.15)) * 0.8
      arm.rotation.y = -easeOut(clamp((p - 0.65) / 0.2)) * 0.55
      if (p > 0.8) record.rotation.y -= 0.02
    },
    anchors: {
      toggle: () => new Vector3(-6.2, 0.7, 0.6), record: () => new Vector3(1.2, 0.9, 0.2), crate: () => new Vector3(-3.6, 1.5, 2.6),
    },
    lookY: 0.9,
  }
}

/** A plain slider, then a balance: music on one end, click notes on the other, a vermilion ball rolling to the low side. */
export const seesaw: Builder = (root, _p, rand) => {
  const slider = new Group(); slider.position.set(-6.4, 0, 0.8)
  slider.add(sketchBox(3.2, 0.1, 0.3, { rand }))
  const thumb = sketchBox(0.4, 0.4, 0.4, { rand }); thumb.position.y = 0.1; slider.add(thumb)
  const stand = new Group(); stand.position.set(2.2, 0, 0)
  stand.add(cone(0.8, 1.5, rand, false, 3))
  const pivot = new Group(); pivot.position.set(2.2, 1.55, 0)
  const plank = sketchBox(7.4, 0.16, 0.6, { rand }); plank.position.y = -0.08; pivot.add(plank)
  // music's end: a record; the sound effects' end: a note head on its stem
  const disc = cyl(0.6, 0.08, rand, false, 18); disc.position.set(-3.2, 0.08, 0); pivot.add(disc)
  const head = sketchBox(0.4, 0.26, 0.3, { rand }); head.position.set(3.2, 0.08, 0); pivot.add(head)
  const stem = sketchBox(0.06, 0.9, 0.06, { rand }); stem.position.set(3.38, 0.2, 0); pivot.add(stem)
  const ball = sketchBox(0.34, 0.34, 0.34, { rand, red: true }); ball.position.y = 0.08; pivot.add(ball)
  root.add(slider, stand, pivot)
  const grow = riser([slider], 0, 0.2)
  const rise = riser([stand, pivot], 0.2, 0.35)
  return {
    update(p, t) {
      sway(root, -0.35, t, 0.05); grow(p); rise(p)
      thumb.position.x = -1.2 + easeInOut(clamp((p - 0.1) / 0.2)) * 1.6
      // tip towards the sound effects, then settle towards music: the low end is the louder
      const k = clamp((p - 0.55) / 0.45), tilt = Math.sin(k * Math.PI * 1.5) * 0.12 * (1 - k) + k * 0.16
      pivot.rotation.z = tilt
      ball.position.x = -3 * easeOut(k) + Math.sin(t * 0.8) * 0.05
    },
    anchors: {
      slider: () => new Vector3(-6.4, 0.4, 0.8), music: () => new Vector3(-1, 2.3, 0), clicks: () => new Vector3(5.4, 1.7, 0),
      pivot: () => new Vector3(2.2, 1.55, 0),
    },
    lookY: 1.2,
  }
}
