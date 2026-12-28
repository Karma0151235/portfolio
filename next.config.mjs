import createMDX from '@next/mdx'

const dev = process.env.NODE_ENV !== 'production'

/**
 * The content policy: everything from this origin, plus the few things embedded from elsewhere (the Scratch game,
 * the demo films, and the live sites of three projects). Inline scripts and styles stay allowed for Next's own
 * bootstrapping, and WebAssembly for the chess engine and the PDF reader; nothing may frame this site.
 */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  'frame-src https://scratch.mit.edu https://www.youtube-nocookie.com https://terang4u.vercel.app https://minto-iota.vercel.app https://maustudyspm.vercel.app',
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ')

const SECURITY = [
  { key: 'Content-Security-Policy', value: CSP },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  headers() {
    return [{ source: '/:path*', headers: SECURITY }]
  },
  pageExtensions: ['ts', 'tsx', 'md', 'mdx'],
  // Work was renamed Projects: keep old links working
  redirects() {
    return [
      { source: '/work', destination: '/projects', permanent: true },
      { source: '/work/:slug', destination: '/projects/:slug', permanent: true },
      // the résumé's old address, for links already sent out
      { source: '/stephen-tee-resume.pdf', destination: '/Stephen_Tee_Resume.pdf', permanent: true },
      // the Music Room's instruments moved into the Song School
      { source: '/music-room', destination: '/song-school', permanent: true },
    ]
  },
}

export default createMDX({})(nextConfig)
