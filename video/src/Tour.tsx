import { loadFont as loadSans } from '@remotion/google-fonts/HankenGrotesk'
import { loadFont as loadSerif } from '@remotion/google-fonts/Newsreader'
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { CAPTIONS, CLOSING, CROSSFADE, OPENING } from './captions'
import { cursorAt, sceneStarts, type CursorPoint } from './timeline'

// the site's own faces: Hanken Grotesk for text and labels, Newsreader for the headline
const { fontFamily: SANS } = loadSans('normal', { weights: ['300', '400', '500'], subsets: ['latin'] })
const { fontFamily: SERIF } = loadSerif('normal', { weights: ['500'], subsets: ['latin'] })
const MONO = SANS

// the site's own colours
const INK = '#1F3FBF', PAPER = '#FAFAF7', TEXT = '#141B33', RED = '#B4361C'
// and its dark ones: the film ends at night, after the ink
const NIGHT = { paper: '12, 14, 19', ink: '#8EA6FF', text: '#E6E9F2' }

export type TourProps = { scenes: { id: string; frames: number; cursor: CursorPoint[] }[] }

const pad = (n: number) => String(n).padStart(4, '0')
const fade = (f: number, len: number, inF: number, outF: number) =>
  interpolate(f, [0, inF, len - outF, len], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })

export const Tour = ({ scenes }: TourProps) => {
  const { durationInFrames } = useVideoConfig()
  const starts = sceneStarts(scenes, CROSSFADE)
  // the music swells in with the model and fades out under the end card
  const volume = (f: number) => 0.8 * interpolate(f, [0, 20, durationInFrames - 75, durationInFrames - 1], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      {scenes.map((s, i) => (
        <Sequence key={s.id} from={starts[i]} durationInFrames={s.frames}>
          <Scene id={s.id} frames={s.frames} cursor={s.cursor} first={i === 0} />
        </Sequence>
      ))}
      <Sequence durationInFrames={80}><Opening /></Sequence>
      <Sequence from={durationInFrames - 110}><Closing /></Sequence>
      <Audio src={staticFile('music.mp3')} volume={volume} />
    </AbsoluteFill>
  )
}

function Scene({ id, frames, cursor, first }: { id: string; frames: number; cursor: CursorPoint[]; first: boolean }) {
  const f = useCurrentFrame()
  const n = Math.min(frames, f + 1)
  const opacity = first ? 1 : interpolate(f, [0, CROSSFADE], [0, 1], { extrapolateRight: 'clamp' })
  const c = cursorAt(cursor, f)
  const cap = CAPTIONS[id]
  return (
    <AbsoluteFill style={{ opacity }}>
      <Img src={staticFile(`frames/${id}/${pad(n)}.jpg`)} style={{ width: '100%', height: '100%' }} />
      {c && <Cursor x={c.x} y={c.y} down={!!c.down} />}
      {cap && <Caption eyebrow={cap.eyebrow} text={cap.text} right={cap.right} opacity={fade(f, Math.min(frames, cap.until ?? frames), 14, 14)} delay={first ? 70 : 0} f={f} />}
    </AbsoluteFill>
  )
}

/** a caption as a drawing's title block: a paper card with a hairline ink rule, low in the frame */
function Caption({ eyebrow, text, right, opacity, delay, f }: { eyebrow: string; text: string; right?: boolean; opacity: number; delay: number; f: number }) {
  const o = opacity * interpolate(f, [delay, delay + 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const rise = interpolate(o, [0, 1], [10, 0])
  return (
    <div style={{
      position: 'absolute', bottom: 70, opacity: o,
      ...(right ? { right: 80, transform: `translateY(${rise}px)` } : { left: '50%', transform: `translate(-50%, ${rise}px)` }),
      background: 'rgba(250, 250, 247, 0.94)', border: `1px solid rgba(31, 63, 191, 0.35)`, borderRadius: 10,
      padding: '18px 30px 20px', boxShadow: '0 10px 40px rgba(20, 27, 51, 0.10)', maxWidth: right ? 900 : 1100, textAlign: right ? 'left' : 'center',
    }}>
      <div style={{ font: `400 15px/1.4 ${MONO}`, letterSpacing: '0.09em', textTransform: 'uppercase', color: INK }}>{eyebrow}</div>
      <div style={{ font: `400 34px/1.25 ${SANS}`, letterSpacing: '-0.01em', color: TEXT, marginTop: 8 }}>{text}</div>
    </div>
  )
}

/** the pointer a headless browser never draws */
function Cursor({ x, y, down }: { x: number; y: number; down: boolean }) {
  return (
    <svg width="28" height="34" viewBox="0 0 28 34" style={{ position: 'absolute', left: x - 3, top: y - 2, transform: `scale(${down ? 0.85 : 1})`, transformOrigin: '3px 2px', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.25))' }}>
      <path d="M3 2 L3 26 L9.5 20 L14 30 L18 28.2 L13.6 18.6 L22 18.6 Z" fill="#111" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}

/** the film opens on paper, then the paper lifts off the model */
function Opening() {
  const f = useCurrentFrame()
  const o = interpolate(f, [45, 78], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const t = interpolate(f, [4, 22], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ background: PAPER, opacity: o, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ opacity: t, transform: `translateY(${(1 - t) * 12}px)`, textAlign: 'center' }}>
        <div style={{ font: `400 18px/1.4 ${MONO}`, letterSpacing: '0.12em', textTransform: 'uppercase', color: INK }}>{OPENING.eyebrow}</div>
        <div style={{ font: `500 128px/1.05 ${SERIF}`, letterSpacing: '-0.02em', color: TEXT, marginTop: 14 }}>{OPENING.title}</div>
        <div style={{ font: `300 40px/1.3 ${SANS}`, color: TEXT, opacity: 0.75, marginTop: 18 }}>{OPENING.sub}</div>
        <div style={{ width: 120, height: 1, background: RED, margin: '34px auto 0' }} />
      </div>
    </AbsoluteFill>
  )
}

/** the end card: where to go next, and the music's credit */
function Closing() {
  const f = useCurrentFrame()
  const o = interpolate(f, [0, 24], [0, 1], { extrapolateRight: 'clamp' })
  const t = interpolate(f, [14, 36], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ background: `rgba(${NIGHT.paper}, ${0.94 * o})`, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ opacity: t, transform: `translateY(${(1 - t) * 12}px)`, textAlign: 'center' }}>
        <div style={{ font: `500 88px/1.1 ${SERIF}`, letterSpacing: '-0.015em', color: NIGHT.text }}>{CLOSING.title}</div>
        <div style={{ font: `400 24px/1.4 ${MONO}`, letterSpacing: '0.06em', color: NIGHT.ink, marginTop: 26 }}>{CLOSING.url}</div>
      </div>
      <div style={{ position: 'absolute', bottom: 46, opacity: t * 0.7, font: `400 15px/1.4 ${MONO}`, color: NIGHT.text, letterSpacing: '0.03em' }}>{CLOSING.credit}</div>
    </AbsoluteFill>
  )
}
