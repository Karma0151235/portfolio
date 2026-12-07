import { LineBasicMaterial, MeshLambertMaterial } from 'three'
import { INK, RED } from '@/styles/tokens'

export const lineMats = {
  ink: new LineBasicMaterial({ color: INK, transparent: true, opacity: 0.85 }),
  inkSoft: new LineBasicMaterial({ color: INK, transparent: true, opacity: 0.35 }),
  inkThin: new LineBasicMaterial({ color: INK, transparent: true, opacity: 0.42 }),
  red: new LineBasicMaterial({ color: RED, transparent: true, opacity: 0.9 }),
  redSoft: new LineBasicMaterial({ color: RED, transparent: true, opacity: 0.4 }),
}

export const cardMat = new MeshLambertMaterial({
  color: 0xfcfbf7, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
})
