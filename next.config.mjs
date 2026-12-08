import createMDX from '@next/mdx'

/** @type {import('next').NextConfig} */
const nextConfig = {
  pageExtensions: ['ts', 'tsx', 'md', 'mdx'],
  // Work was renamed Projects: keep old links working
  redirects() {
    return [
      { source: '/work', destination: '/projects', permanent: true },
      { source: '/work/:slug', destination: '/projects/:slug', permanent: true },
      // the Music Room's instruments moved into the Song School
      { source: '/music-room', destination: '/song-school', permanent: true },
    ]
  },
}

export default createMDX({})(nextConfig)
