import { ImageResponse } from 'next/og'

export const alt = 'Stephen Tee: from the business case to the build.'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** Plan of the site's card model, drawn flat, beside the headline. */
export default function OG() {
  const ink = '#1F3FBF'
  const s = 5.2 // plan units → px
  const room = (x: number, y: number, w: number, h: number) => (
    <div style={{ position: 'absolute', left: x * s, top: y * s, width: w * s, height: h * s, border: `3px solid ${ink}`, background: '#FBFAF6' }} />
  )
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#F3F4F7', padding: 72, fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', flexDirection: 'column', width: 520 }}>
          <div style={{ fontSize: 22, color: ink, letterSpacing: 3 }}>STEPHEN TEE · KUALA LUMPUR</div>
          <div style={{ fontSize: 68, lineHeight: 1.04, color: '#1B2740', marginTop: 28, letterSpacing: -2 }}>From the business case to the build.</div>
          <div style={{ fontSize: 28, color: '#4A5570', marginTop: 28 }}>I turn a business problem into a working product, and measure what it changed.</div>
        </div>
        <div style={{ position: 'relative', display: 'flex', width: 520, height: 420, marginLeft: 40, marginTop: 40 }}>
          {room(0, 30, 7, 16)}
          {room(7, 22, 43, 32)}
          <div style={{ position: 'absolute', left: 64 * s, top: 22 * s, width: 32 * s, height: 32 * s, borderRadius: 999, border: `3px solid ${ink}`, background: '#FBFAF6' }} />
          <div style={{ position: 'absolute', left: 62 * s, top: 22 * s, width: 18 * s, height: 32 * s, border: `3px solid ${ink}`, borderRight: 'none', background: '#FBFAF6' }} />
          {room(50, 6, 12, 64)}
          <div style={{ position: 'absolute', left: 28 * s, top: 66 * s, width: 10 * s, height: 10 * s, border: '3px solid #B4361C', borderRadius: 14 }} />
        </div>
      </div>
    ),
    size,
  )
}
