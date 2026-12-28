import { loadFont as loadSans } from '@remotion/google-fonts/HankenGrotesk'
import { loadFont as loadSerif } from '@remotion/google-fonts/Newsreader'
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { BEAT, END, END_AT, SHOTS, VIEW, type Copy, type ShotDef, type Stat } from './edit'
import { MASTER, soundtrack } from './sound'
import { cameraAt, countAt, cursorAt, easeOut, framing, shotStarts, type CursorPoint, type Mark } from './timeline'

// the site's own faces: Hanken Grotesk for text and labels, Newsreader for the headline
const { fontFamily: SANS } = loadSans('normal', { weights: ['400', '500'], subsets: ['latin'] })
const { fontFamily: SERIF } = loadSerif('normal', { weights: ['500'], subsets: ['latin'] })

// the site's own colours, by day and by night; vermilion is kept for outcomes
const DAY = { ink: '#1F3FBF', paper: '#FAFAF7', text: '#0E1A33', red: '#B4361C' }
const NIGHT = { ink: '#8EA6FF', paper: '#0C0E13', text: '#ECEEF4' }

export type Filmed = Record<string, { cursor: CursorPoint[]; marks: Mark[] }>
export type TourProps = { filmed: Filmed }

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const between = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], clamp)
const frameOf = (id: string, f: number) => staticFile(`frames/${id}/${String(f + 1).padStart(4, '0')}.jpg`)

export const Tour = ({ filmed }: TourProps) => {
  const starts = shotStarts(SHOTS, BEAT)
  return (
    <AbsoluteFill style={{ background: DAY.paper }}>
      {SHOTS.map((s, i) => (
        <Sequence key={s.id} name={s.id} from={starts[i]} durationInFrames={s.beats * BEAT}>
          {s.figure ? <Drawing shot={s} /> : <Site shot={s} filmed={filmed[s.id]} />}
        </Sequence>
      ))}
      {soundtrack(filmed).map((c, i) => (
        <Sequence key={`${c.file}-${i}`} name={c.file} from={c.at}>
          <Audio src={staticFile(`sfx/${c.file}.wav`)} volume={MASTER * c.volume} />
        </Sequence>
      ))}
      <Music />
    </AbsoluteFill>
  )
}

/** the track runs from its first beat; its own ending is the film's */
function Music() {
  const { durationInFrames: end } = useVideoConfig()
  return <Audio src={staticFile('music.mp3')} volume={(f) => MASTER * 0.92 * interpolate(f, [end - 60, end - 1], [1, 0], clamp)} />
}

/** a story's drawing building itself on the right, and one thing to read on the left, always in the same place */
function Drawing({ shot }: { shot: ShotDef }) {
  const f = useCurrentFrame(), { width } = useVideoConfig()
  const len = shot.beats * BEAT
  // each cut lands a touch close and settles, then drifts in: the frame is never quite still
  const z = 1 + 0.05 * (1 - easeOut(between(f, 0, 34))) + 0.03 * (f / len)
  return (
    // white behind: the drawing brings its own paper, and multiplying the two would tint it twice
    <AbsoluteFill style={{ background: '#fff' }}>
      <Paper f={f} />
      <Img src={frameOf(shot.id, f)} style={{ position: 'absolute', width, mixBlendMode: 'multiply', transform: `scale(${z})`, transformOrigin: '68% 52%' }} />
      <Words copy={shot.copy!} f={f} />
    </AbsoluteFill>
  )
}

/** the site's drawing paper: a faint ruled grid, moving slower than the drawing on it */
function Paper({ f }: { f: number }) {
  const line = 'rgba(31, 63, 191, 0.05)'
  return <AbsoluteFill style={{
    backgroundImage: `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px)`,
    backgroundSize: '48px 48px', backgroundPosition: `${-f * 0.06}px ${-f * 0.03}px`,
    maskImage: 'linear-gradient(90deg, transparent 30%, #000 55%)',
  }} />
}

/** a line of words rising out of its own baseline, one word after another */
function Rise({ text, f, at, gap = 3 }: { text: string; f: number; at: number; gap?: number }) {
  return <>{text.split(' ').map((w, i) => {
    const k = easeOut(between(f, at + i * gap, at + i * gap + 26))
    return (
      <span key={i} style={{ display: 'inline-block', overflow: 'hidden', verticalAlign: 'top', padding: '0 0.04em 0.14em', margin: '0 -0.04em -0.14em' }}>
        <span style={{ display: 'inline-block', transform: `translateY(${(1 - k) * 112}%)`, whiteSpace: 'pre' }}>{w}{' '}</span>
      </span>
    )
  })}</>
}

function Words({ copy, f }: { copy: Copy; f: number }) {
  const { eyebrow, title, stat, note } = copy
  const at = eyebrow ? 6 : 2
  return (
    <div style={{ position: 'absolute', left: 112, top: 0, bottom: 0, width: 760, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 30 }}>
      {eyebrow && <div style={{ font: `500 27px/1.35 ${SANS}`, color: DAY.ink, opacity: between(f, 2, 18) }}>{eyebrow}</div>}
      {title && <div style={{ font: `500 ${stat && eyebrow ? 92 : 104}px/1.04 ${SERIF}`, letterSpacing: '-0.025em', color: DAY.text, maxWidth: stat ? (eyebrow ? 600 : 640) : undefined }}><Rise text={title} f={f} at={at} /></div>}
      {stat && <Number stat={stat} f={f - (title ? 14 : 4)} big={!title} />}
      {note && <div style={{ font: `400 34px/1.4 ${SANS}`, color: DAY.text, maxWidth: 560, opacity: 0.78 * between(f, 44, 66) }}>{note}</div>}
    </div>
  )
}

/** an outcome, in vermilion, counting up to itself */
function Number({ stat, f, big }: { stat: Stat; f: number; big: boolean }) {
  const { value, prefix = '', suffix = '', caption } = stat
  const shown = typeof value === 'number' ? `${prefix}${countAt(value, f, 48)}${suffix}` : value
  const k = easeOut(between(f, 0, 26))
  return (
    <div>
      <div style={{ font: `500 ${!big ? 132 : prefix.length > 1 ? 144 : 210}px/1 ${SANS}`, letterSpacing: '-0.055em', color: DAY.red, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', opacity: between(f, 0, 8), transform: `translateY(${(1 - k) * 34}px)`, marginLeft: -6 }}>{shown}</div>
      <div style={{ font: `400 36px/1.35 ${SANS}`, color: DAY.text, marginTop: 18, opacity: between(f, 12, 30) }}>{caption}</div>
    </div>
  )
}

/** the real site, seen through a camera that goes to whatever matters */
function Site({ shot, filmed }: { shot: ShotDef; filmed?: Filmed[string] }) {
  const f = useCurrentFrame(), { width, height } = useVideoConfig()
  const cam = cameraAt(shot.camera!, f)
  const { left, top } = framing(cam, VIEW.w, VIEW.h)
  const k = width / VIEW.w
  const c = cursorAt(filmed?.cursor ?? [], f)
  const clicks = (filmed?.marks ?? []).filter((m) => m.kind === 'click' && f >= m.f && f < m.f + 32)
  const cap = shot.caption
  return (
    <AbsoluteFill style={{ background: DAY.paper, overflow: 'hidden' }}>
      <Img src={frameOf(shot.id, f)} style={{ position: 'absolute', left: left * k, top: top * k, width: width * cam.z, height: height * cam.z }} />
      {c && clicks.map((m) => <Ring key={m.f} x={(left + c.x * cam.z) * k} y={(top + c.y * cam.z) * k} t={(f - m.f) / 32} />)}
      {c && <Cursor x={(left + c.x * cam.z) * k} y={(top + c.y * cam.z) * k} down={!!c.down} f={f} />}
      {cap && <Caption text={cap.text} x={cap.x} y={cap.y} f={f - cap.from} len={cap.to - cap.from} />}
      {shot.id === 'night' && <End f={f - END_AT} />}
    </AbsoluteFill>
  )
}

function Caption({ text, x, y, f, len }: { text: string; x: number; y: number; f: number; len: number }) {
  if (f < 0) return null
  const page = '247, 249, 251' // the home page by day: the panel is the page itself, cleared
  return (
    <AbsoluteFill style={{ opacity: 1 - between(f, len - 20, len) }}>
      <AbsoluteFill style={{ background: `linear-gradient(90deg, rgba(${page}, 0) ${x - 75}px, rgb(${page}) ${x - 10}px)`, opacity: between(f, 0, 24) }} />
      <div style={{ position: 'absolute', left: x, top: y, width: 1920 - x - 80, font: `500 76px/1.06 ${SERIF}`, letterSpacing: '-0.025em', color: DAY.text }}><Rise text={text} f={f} at={8} /></div>
    </AbsoluteFill>
  )
}

/** the pointer a headless browser never draws, large enough to follow on a phone */
function Cursor({ x, y, down, f }: { x: number; y: number; down: boolean; f: number }) {
  return (
    <svg width="46" height="56" viewBox="0 0 28 34" style={{ position: 'absolute', left: x - 5, top: y - 3, opacity: between(f, 0, 10), transform: `scale(${down ? 0.86 : 1})`, transformOrigin: '5px 3px', filter: 'drop-shadow(0 3px 5px rgba(0,0,0,.28))' }}>
      <path d="M3 2 L3 26 L9.5 20 L14 30 L18 28.2 L13.6 18.6 L22 18.6 Z" fill="#111" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}

/** a press, seen as well as heard */
function Ring({ x, y, t }: { x: number; y: number; t: number }) {
  const r = 12 + 54 * easeOut(t)
  return <div style={{ position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', border: `3px solid ${DAY.ink}`, opacity: 0.7 * (1 - t) }} />
}

/** the end card: the night takes back the page's words and leaves the model, turning, beside where to go next */
function End({ f }: { f: number }) {
  if (f < 0) return null
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `linear-gradient(90deg, ${NIGHT.paper} 37%, transparent 47%), linear-gradient(0deg, ${NIGHT.paper} 14%, transparent 22%), linear-gradient(180deg, ${NIGHT.paper} 6%, transparent 10%)`, opacity: between(f, 0, 26) }} />
      <div style={{ position: 'absolute', left: 112, top: 0, bottom: 0, width: 640, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 30 }}>
        <div style={{ font: `500 30px/1.35 ${SANS}`, color: NIGHT.ink, opacity: between(f, 14, 34) }}>{END.name}</div>
        <div style={{ font: `500 104px/1.04 ${SERIF}`, letterSpacing: '-0.025em', color: NIGHT.text }}><Rise text={END.title} f={f} at={20} gap={5} /></div>
        <div style={{ font: `500 40px/1.35 ${SANS}`, color: NIGHT.ink, opacity: between(f, 60, 84) }}>{END.url}</div>
      </div>
      <div style={{ position: 'absolute', left: 112, bottom: 60, font: `400 20px/1.4 ${SANS}`, color: NIGHT.text, opacity: 0.6 * between(f, 84, 110) }}>{END.credit}</div>
    </AbsoluteFill>
  )
}
