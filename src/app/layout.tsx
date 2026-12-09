import { site } from '@/content/site'
import type { Metadata } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import { Ambient } from '@/ui/Ambient'
import { CommandPalette } from '@/ui/CommandPalette'
import { Recorder } from '@/visits/Recorder'
import './globals.css'

const sans = Inter({ subsets: ['latin'], weight: ['300', '400', '500', '600'], variable: '--font-sans' })
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400'], variable: '--font-mono' })

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: 'Stephen Tee', template: '%s · Stephen Tee' },
  description: 'From the business case to the build. I turn a business problem into a working product, and measure what it changed.',
  openGraph: { type: 'website', siteName: 'Stephen Tee' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <a href="#main" className="skip">Skip to content</a>
        {children}
        <CommandPalette />
        <Ambient />
        <Recorder />
      </body>
    </html>
  )
}
