import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Mountains_of_Christmas, Noto_Sans_Malayalam } from 'next/font/google'
import { PwaRegister } from '@/components/pwa-register'
import './globals.css'

const holidayDisplay = Mountains_of_Christmas({ subsets: ['latin'], weight: '700', variable: '--font-display' })
const notoMalayalam = Noto_Sans_Malayalam({ subsets: ['malayalam'], variable: '--font-malayalam' })

export const metadata: Metadata = {
  title: 'MBC Christmas Diary | Season’s Greetings from Peermade',
  description: 'Share a Christmas wish, upload and crop a photo, and celebrate the season with the MBCCET family in Peermade.',
  icons: { icon: '/mbc-college-crest.png', apple: '/mbc-college-crest.png' },
  openGraph: {
    type: 'website',
    title: 'MBC Christmas Diary | Merry Christmas',
    description: 'Share Christmas wishes and photo memories with the MBCCET family in Peermade.',
    images: [{
      url: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/meta-hUeWCqJo76crlYXRuOQAyIyW1XAZno.png',
      width: 1200,
      height: 630,
      alt: 'Merry Christmas greeting over a photo of the MBCCET campus.',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MBC Christmas Diary | Merry Christmas',
    description: 'Share Christmas wishes and photo memories with the MBCCET family in Peermade.',
    images: ['https://hebbkx1anhila5yf.public.blob.vercel-storage.com/meta-hUeWCqJo76crlYXRuOQAyIyW1XAZno.png'],
  },
  manifest: '/manifest.webmanifest',
}

export const viewport: Viewport = { colorScheme: 'dark', themeColor: '#123b30', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className="bg-background"><body className={`${holidayDisplay.variable} ${notoMalayalam.variable} font-sans antialiased`}>{children}<PwaRegister />{process.env.NODE_ENV === 'production' && <Analytics />}</body></html>
}
