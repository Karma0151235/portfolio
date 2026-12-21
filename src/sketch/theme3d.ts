import { Color, HemisphereLight, Light, LineBasicMaterial, MeshBasicMaterial, MeshLambertMaterial, ShadowMaterial, type Material, type Object3D } from 'three'
import { INK, RED } from '@/styles/tokens'
import { theme, type Theme } from '@/ui/theme'

/**
 * The 3D drawings' colours in each theme. Light is the card-and-ink model as it has always been drawn; dark is the
 * Ink theme: graphite card (its sides fall out of the lighting, darker still), the lifted blue and coral for lines,
 * and shadows near black, deeper than the paper they fall on.
 */
export function palette3d(t: Theme) {
  const dark = t === 'dark'
  return {
    card: dark ? 0x1e2230 : 0xfcfbf7,
    ink: dark ? 0x8ea6ff : INK,
    red: dark ? 0xff8566 : RED,
    /** the opacity of a shadow drawn at 0.08 in light; others scale with it */
    shadow: dark ? 0.55 : 0.08,
    /** the light bouncing up from the ground */
    hemiGround: dark ? 0x3a4050 : 0xe6e9f4,
    /** how bright the lights are, against light's: dark keeps the graphite from washing out to grey */
    light: dark ? 0.32 : 1,
  }
}

/** a shadow's opacity in the theme, given its opacity in light */
export const shade = (light: number, t: Theme) => (t === 'dark' ? Math.min(0.7, (light * palette3d('dark').shadow) / 0.08) : light)

const CARDISH = 0.8 // a lit material at least this light is a card face; darker ones (a record, a label) keep their colour
type Saved = { color?: number; opacity: number; ground?: number; intensity?: number; emissive?: number }

/**
 * Mark a card material as washed with a content colour (a vertical, a field of study), at `mix` over the card, so
 * dark mode can lay the same colour over graphite instead of turning it grey.
 */
export function washed<M extends MeshLambertMaterial>(m: M, color: string | number, mix: number): M {
  m.userData.wash = { color: new Color(color).getHex(), mix }
  m.color.set(palette3d('light').card).lerp(new Color(color), mix)
  return m
}

const lum = (c: Color) => c.getHSL({ h: 0, s: 0, l: 0 }).l

/**
 * Re-colour everything in a scene for a theme: materials and lights. The light values are remembered on first
 * touch, so flipping back restores them exactly, however often the visitor flips.
 */
export function recolor(root: Object3D, t: Theme) {
  const p = palette3d(t), seen = new Set<object>()
  const once = <T extends object>(x: T, f: (x: T) => void) => { if (!seen.has(x)) { seen.add(x); f(x) } }
  const keep = (x: { userData: Record<string, unknown> }, s: () => Saved): Saved => (x.userData.light ??= s()) as Saved
  root.traverse((o) => {
    if (o instanceof Light) {
      once(o, (l) => {
        const s = keep(l, () => ({ opacity: 1, intensity: l.intensity, ground: l instanceof HemisphereLight ? l.groundColor.getHex() : undefined }))
        l.intensity = s.intensity! * p.light
        if (l instanceof HemisphereLight) l.groundColor.set(t === 'dark' ? p.hemiGround : s.ground!)
      })
      return
    }
    const mats = (o as Object3D & { material?: Material | Material[] }).material
    if (!mats) return
    for (const m of Array.isArray(mats) ? mats : [mats]) once(m, (m) => recolorMaterial(m, t, p, keep))
  })
}

function recolorMaterial(m: Material, t: Theme, p: ReturnType<typeof palette3d>, keep: (x: Material, s: () => Saved) => Saved) {
  if (m instanceof ShadowMaterial) {
    const s = keep(m, () => ({ opacity: m.opacity }))
    // a shadow can ask for its own depth in dark (userData.dark): a story drawing's long shadows, at the model's depth,
    // read as black slabs across the drawing
    m.opacity = t === 'dark' && typeof m.userData.dark === 'number' ? m.userData.dark : shade(s.opacity, t)
    return
  }
  const colored = m as Material & { color?: Color; map?: unknown }
  if (!colored.color || colored.map) return // pictures (logo faces, record labels) are repainted by their owners
  const em = (m as Material & { emissive?: Color }).emissive
  const s = keep(m, () => ({ color: colored.color!.getHex(), opacity: m.opacity, emissive: em?.getHex() }))
  const c = colored.color, light = new Color(s.color!)
  if (t === 'light') { c.copy(light); if (em) em.set(s.emissive!); return }
  // a part given its own dark colour (a record that turns pale, a bell that catches the light) takes it as it is
  if (typeof m.userData.dark === 'number') { c.set(m.userData.dark); return }
  const isInk = s.color === INK, isRed = s.color === RED
  if (m instanceof LineBasicMaterial || m instanceof MeshBasicMaterial) {
    if (isInk) c.set(p.ink); else if (isRed) c.set(p.red)
    return
  }
  if (m instanceof MeshLambertMaterial) {
    const wash = m.userData.wash as { color: number; mix: number } | undefined
    if (wash) c.set(p.card).lerp(new Color(wash.color), wash.mix * 0.9)
    else if (lum(light) >= CARDISH) c.set(p.card)
    // a glow keeps its share of the face's colour, at the dark lights' level, so it never lifts graphite to grey
    if (em && s.emissive) em.copy(c).multiplyScalar(0.22 * p.light)
  }
}

/**
 * For a scene's frame loop: re-colours the scene when the theme changes, and repaints its pictures (logo faces,
 * crests) whenever they were painted for another theme than the page's: `painted` is the theme they were built in,
 * so a flip while the scene was still off screen is caught on its first frame.
 */
export function themeFollower(root: Object3D, painted: Theme, repaint?: (t: Theme) => void) {
  let drawn: Theme | null = null
  /** `t`, the theme to paint (the ink draws both while it spreads); by default the page's at its own spot */
  return (t: Theme = theme.get()) => {
    if (t === drawn) return
    if (t !== painted && repaint) { repaint(t); painted = t }
    drawn = t
    recolor(root, t)
  }
}
