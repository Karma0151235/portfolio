import { pick, passThrough } from './through'

const R = (l: number, t: number, w: number, h: number) => () => ({ left: l, top: t, right: l + w, bottom: t + h, width: w, height: h, x: l, y: t, toJSON() {} })
const html = document.documentElement
let off = () => {}
beforeEach(() => {
  document.body.innerHTML = '<div id="host"><canvas id="cv"></canvas></div><button id="btn">ok</button><a id="lnk" href="#x">go</a>'
  document.getElementById('cv')!.getBoundingClientRect = R(0, 0, 800, 600)
  document.getElementById('btn')!.getBoundingClientRect = R(100, 100, 80, 30)
  document.getElementById('lnk')!.getBoundingClientRect = R(300, 100, 40, 20)
  off = passThrough()
})
afterEach(() => { off(); html.className = '' })

const press = (type: string, x: number, y: number) => html.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y }))

describe('while a page transition plays, presses still reach what is under the pointer', () => {
  it('picks the smallest thing under the point: a button over the 3D beats the 3D', () => {
    expect(pick(120, 110)?.id).toBe('btn')
    expect(pick(500, 400)?.id).toBe('cv')
    expect(pick(900, 700)).toBeNull()
  })
  it('a click on the page root during the dark-mode ink lands on the button under it', () => {
    html.classList.add('inking')
    const hit = vi.fn(); document.getElementById('btn')!.addEventListener('click', hit)
    press('click', 120, 110)
    expect(hit).toHaveBeenCalledTimes(1)
  })
  it('presses and drags reach the 3D, during a page opening too', () => {
    html.classList.add('pop')
    const seen: string[] = []
    document.getElementById('host')!.addEventListener('pointerdown', () => seen.push('down'))
    document.getElementById('host')!.addEventListener('pointermove', () => seen.push('move'))
    html.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 500, clientY: 400 }))
    html.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 510, clientY: 400 }))
    expect(seen).toEqual(['down', 'move'])
  })
  it('does nothing when no transition is playing', () => {
    const hit = vi.fn(); document.getElementById('btn')!.addEventListener('click', hit)
    press('click', 120, 110)
    expect(hit).not.toHaveBeenCalled()
  })
})
