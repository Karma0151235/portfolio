import { Color, DirectionalLight, HemisphereLight, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Scene, ShadowMaterial, BufferGeometry } from 'three'
import { palette3d, recolor, themeFollower, washed } from './theme3d'
import { theme } from '@/ui/theme'
import { INK, RED } from '@/styles/tokens'

const hex = (c: Color) => c.getHex()

describe('palette3d', () => {
  it('light is the card-and-ink model, on card a step off white', () => {
    expect(palette3d('light').card).toBe(0xf8f7f2)
    expect(palette3d('light').ink).toBe(INK)
  })
  it('dark: graphite cards, the lifted ink and coral, deep shadows', () => {
    const p = palette3d('dark')
    expect(p.card).toBe(0x262b3a)
    expect(p.ink).toBe(0x8ea6ff)
    expect(p.red).toBe(0xff8566)
    expect(p.shadow).toBe(0.55)
  })
})

describe('recolor', () => {
  function scene() {
    const s = new Scene()
    const card = new MeshLambertMaterial({ color: 0xf8f7f2 })
    const tint = washed(new MeshLambertMaterial(), '#1F7A4D', 0.34)
    const ink = new LineBasicMaterial({ color: INK, transparent: true, opacity: 0.85 })
    const red = new LineBasicMaterial({ color: RED })
    const shade = new ShadowMaterial({ opacity: 0.08 })
    const vinyl = new MeshLambertMaterial({ color: 0x1d2333 })
    const logo = new MeshBasicMaterial({ color: 0xffffff, transparent: true })
    const hemi = new HemisphereLight(0xffffff, 0xe6e9f4, 2.6), sun = new DirectionalLight(0xffffff, 1.2)
    const g = new PlaneGeometry(1, 1)
    s.add(new Mesh(g, card), new Mesh(g, tint), new Line(new BufferGeometry(), ink), new Line(new BufferGeometry(), red), new Mesh(g, shade), new Mesh(g, vinyl), new Mesh(g, logo), hemi, sun)
    return { s, card, tint, ink, red, shade, vinyl, logo, hemi, sun }
  }
  it('a shadow that asks for its own dark depth gets it, and goes back to its light one', () => {
    const m = new ShadowMaterial({ opacity: 0.08 }); m.userData.dark = 0.26
    const s = new Scene(); s.add(new Mesh(new BufferGeometry(), m))
    recolor(s, 'dark'); expect(m.opacity).toBeCloseTo(0.26, 3)
    recolor(s, 'light'); expect(m.opacity).toBe(0.08)
  })
  it('turns a scene dark: cards to graphite, lines to the lifted ink, shadows deeper, lights down', () => {
    const x = scene()
    recolor(x.s, 'dark')
    expect(hex(x.card.color)).toBe(0x262b3a)
    expect(hex(x.ink.color)).toBe(0x8ea6ff)
    expect(x.ink.opacity).toBe(0.85)
    expect(hex(x.red.color)).toBe(0xff8566)
    expect(x.shade.opacity).toBeCloseTo(0.55, 2)
    expect(x.hemi.intensity).toBeLessThan(1.2)
    expect(x.sun.intensity).toBeLessThan(0.6)
  })
  it('a washed card keeps its colour, laid over graphite', () => {
    const x = scene()
    recolor(x.s, 'dark')
    const c = x.tint.color
    expect(hex(c)).not.toBe(0x262b3a)
    expect(c.g).toBeGreaterThan(c.r) // still green
    expect(c.getHSL({ h: 0, s: 0, l: 0 }).l).toBeLessThan(0.3) // and dark
  })
  it('a glow on a washed card follows it, so the graphite is never lifted to grey', () => {
    const m = washed(new MeshLambertMaterial(), '#1F7A4D', 0.34)
    m.emissive.copy(m.color).multiplyScalar(0.22)
    const light = m.emissive.getHex(), s = new Scene(); s.add(new Mesh(new PlaneGeometry(1, 1), m))
    recolor(s, 'dark')
    expect(m.emissive.getHSL({ h: 0, s: 0, l: 0 }).l).toBeLessThan(0.05)
    recolor(s, 'light')
    expect(m.emissive.getHex()).toBe(light)
  })
  it('leaves what is already dark, and pictures, alone', () => {
    const x = scene()
    recolor(x.s, 'dark')
    expect(hex(x.vinyl.color)).toBe(0x1d2333)
    expect(hex(x.logo.color)).toBe(0xffffff)
  })
  it('back to light restores every value exactly, however many times it flips', () => {
    const x = scene()
    for (let i = 0; i < 3; i++) { recolor(x.s, 'dark'); recolor(x.s, 'light') }
    expect(hex(x.card.color)).toBe(0xf8f7f2)
    expect(hex(x.ink.color)).toBe(INK)
    expect(x.shade.opacity).toBe(0.08)
    expect(x.hemi.intensity).toBe(2.6)
    expect(x.sun.intensity).toBe(1.2)
    expect(hex(x.hemi.groundColor)).toBe(0xe6e9f4)
  })
})

describe('themeFollower', () => {
  afterEach(() => { delete document.documentElement.dataset.theme })
  it('repaints pictures painted for one theme when the page is in another by the first frame drawn', () => {
    const painted: string[] = [], m = new LineBasicMaterial({ color: INK }), s = new Scene(); s.add(new Line(new BufferGeometry(), m))
    const follow = themeFollower(s, 'light', (t) => painted.push(t))
    theme.set('dark') // flipped while the scene was off screen, before its first frame
    follow()
    expect(painted).toEqual(['dark'])
    expect(m.color.getHex()).toBe(0x8ea6ff)
    follow()
    expect(painted).toEqual(['dark'])
    theme.set('light'); follow()
    expect(painted).toEqual(['dark', 'light'])
  })
  it('paints a theme it is given, whatever the page is in (the ink draws both while it spreads)', () => {
    const painted: string[] = [], m = new LineBasicMaterial({ color: INK }), s = new Scene(); s.add(new Line(new BufferGeometry(), m))
    theme.set('light')
    const follow = themeFollower(s, 'light', (t) => painted.push(t))
    follow('dark'); expect(m.color.getHex()).toBe(0x8ea6ff); expect(painted).toEqual(['dark'])
    follow('light'); expect(m.color.getHex()).toBe(INK); expect(painted).toEqual(['dark', 'light'])
  })
  it('does not repaint what is already right', () => {
    const painted: string[] = []
    theme.set('dark')
    themeFollower(new Scene(), 'dark', (t) => painted.push(t))()
    expect(painted).toEqual([])
  })
})

describe('a part with its own dark colour', () => {
  it('takes it in dark and gets its own colour back in light', () => {
    const m = new MeshLambertMaterial({ color: 0x1d2333 }); m.userData.dark = 0xc9cfdc
    const s = new Scene(); s.add(new Mesh(new BufferGeometry(), m))
    recolor(s, 'dark'); expect(m.color.getHex()).toBe(0xc9cfdc)
    recolor(s, 'light'); expect(m.color.getHex()).toBe(0x1d2333)
  })
  it('lines too', () => {
    const m = new LineBasicMaterial({ color: INK }); m.userData.dark = 0x3a4a8a
    const s = new Scene(); s.add(new Line(new BufferGeometry(), m))
    recolor(s, 'dark'); expect(m.color.getHex()).toBe(0x3a4a8a)
  })
})
