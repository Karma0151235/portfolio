import { site } from '@/content/site'
import type { Metadata } from 'next'
import { Bodoni_Moda, Hanken_Grotesk } from 'next/font/google'
import { Ambient } from '@/ui/Ambient'
import { CommandPalette } from '@/ui/CommandPalette'
import { Footer } from '@/ui/Footer'
import { Recorder } from '@/visits/Recorder'
import './globals.css'

// headings in a high-contrast serif, in the spirit of the consulting house style (McKinsey's Bower); everything else in Hanken Grotesk
const sans = Hanken_Grotesk({ subsets: ['latin'], weight: ['300', '400', '500', '600'], variable: '--font-sans' })
const serif = Bodoni_Moda({ subsets: ['latin'], axes: ['opsz'], variable: '--font-serif' })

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
        {children}
        <Footer />
        <CommandPalette />
        <Ambient />
        <Recorder />
      </body>
    </html>
  )
}
