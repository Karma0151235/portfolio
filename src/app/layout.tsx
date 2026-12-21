import { site } from '@/content/site'
import type { Metadata } from 'next'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { PopFrame } from '@/pop/PopFrame'
import { Hanken_Grotesk, Newsreader } from 'next/font/google'
import { Ambient } from '@/ui/Ambient'
import { ThemeIcon } from '@/theme/ThemeIcon'
import { PassThrough } from '@/ui/PassThrough'
import { CommandPalette } from '@/ui/CommandPalette'
import { Footer } from '@/ui/Footer'
import { Recorder } from '@/visits/Recorder'
import './globals.css'
import { SketchStage } from '@/sketch/SketchStage'
import { JsonLd, personLd, websiteLd } from '@/seo/jsonLd'
import { THEME_BOOT } from '@/ui/theme'

// headings in Newsreader, a calm editorial serif with optical sizes; everything else in Hanken Grotesk
const sans = Hanken_Grotesk({ subsets: ['latin'], weight: ['300', '400', '500', '600'], variable: '--font-sans' })
const serif = Newsreader({ subsets: ['latin'], weight: ['500'], variable: '--font-serif' })

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: 'Stephen Tee', template: '%s · Stephen Tee' },
  description: 'From the business case to the build. I turn a business problem into a working product, and measure what it changed.',
  openGraph: { type: 'website', siteName: 'Stephen Tee' },
  twitter: { card: 'summary_large_image' },
  // the résumé as plain text, for tools that read a page rather than look at it
  alternates: { types: { 'text/plain': '/resume.txt' } },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // the theme is set by the script below before the first paint, so <html> differs from the server's on purpose
    <html lang="en" data-theme="light" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        {/* sets the theme and puts in the tab icon for it, before anything loads: Safari reads the icon only then. Without
            scripts, browsers fall back to /favicon.ico */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>
        <JsonLd items={[websiteLd(), personLd()]} />
        <a href="#main" className="skip">Skip to content</a>
        <SketchStage>
          {children}
        </SketchStage>
        <Footer />
        <PopFrame />
        <CommandPalette />
        <Ambient />
        <ThemeIcon />
        <PassThrough />
        <Recorder />
        {process.env.VERCEL && <Analytics />}
        {/* how fast the site answers taps and clicks for real visitors, not the test browser */}
        {process.env.VERCEL && <SpeedInsights />}
      </body>
    </html>
  )
}
