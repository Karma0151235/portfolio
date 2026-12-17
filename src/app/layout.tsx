import { site } from '@/content/site'
import type { Metadata } from 'next'
import { Analytics } from '@vercel/analytics/next'
import { PopFrame } from '@/pop/PopFrame'
import { Hanken_Grotesk, Newsreader } from 'next/font/google'
import { Ambient } from '@/ui/Ambient'
import { CommandPalette } from '@/ui/CommandPalette'
import { Footer } from '@/ui/Footer'
import { Recorder } from '@/visits/Recorder'
import './globals.css'
import { SketchStage } from '@/sketch/SketchStage'

// headings in Newsreader, a calm editorial serif with optical sizes; everything else in Hanken Grotesk
const sans = Hanken_Grotesk({ subsets: ['latin'], weight: ['300', '400', '500', '600'], variable: '--font-sans' })
const serif = Newsreader({ subsets: ['latin'], weight: ['500'], variable: '--font-serif' })

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: 'Stephen Tee', template: '%s · Stephen Tee' },
  description: 'From the business case to the build. I turn a business problem into a working product, and measure what it changed.',
  openGraph: { type: 'website', siteName: 'Stephen Tee' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <a href="#main" className="skip">Skip to content</a>
        <SketchStage>
          {children}
        </SketchStage>
        <Footer />
        <PopFrame />
        <CommandPalette />
        <Ambient />
        <Recorder />
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  )
}
