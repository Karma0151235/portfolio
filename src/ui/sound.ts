'use client'

const KEY = 'pf.sound'
type Size = 'small' | 'medium' | 'large'
const DECAY: Record<Size, number> = { small: 0.6, medium: 1.6, large: 3.2 }

let ctx: AudioContext | null = null
const listeners = new Set<(on: boolean) => void>()

function impulse(ac: AudioContext, seconds: number) {
  const len = Math.floor(ac.sampleRate * seconds), buf = ac.createBuffer(2, len, ac.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3)
  }
  return buf
}

export const sound = {
  enabled(): boolean {
    try { return localStorage.getItem(KEY) === '1' } catch { return false }
  },
  set(on: boolean) {
    try { localStorage.setItem(KEY, on ? '1' : '0') } catch {}
    listeners.forEach((l) => l(on))
    if (on && typeof AudioContext !== 'undefined') { ctx ??= new AudioContext(); void ctx.resume() }
  },
  subscribe(l: (on: boolean) => void) { listeners.add(l); return () => { listeners.delete(l) } },
  /** A soft tone with reverb sized to the room you entered. */
  roomTone(size: Size) {
    if (!sound.enabled() || typeof AudioContext === 'undefined') return
    ctx ??= new AudioContext()
    const ac = ctx, t = ac.currentTime
    const out = ac.createGain(); out.gain.value = 0.25
    const verb = ac.createConvolver(); verb.buffer = impulse(ac, DECAY[size])
    const wet = ac.createGain(); wet.gain.value = 0.7
    out.connect(ac.destination); verb.connect(wet).connect(ac.destination)
    const base = size === 'large' ? 196 : size === 'medium' ? 262 : 392
    ;[[1, 1], [2, 0.35], [3, 0.12]].forEach(([r, a]) => {
      const o = ac.createOscillator(), g = ac.createGain()
      o.type = 'sine'; o.frequency.value = base * r
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * 0.5, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2)
      o.connect(g); g.connect(out); g.connect(verb); o.start(t); o.stop(t + 1.4)
    })
  },
}
