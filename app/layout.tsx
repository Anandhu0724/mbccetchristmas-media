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
  openGraph: { title: 'MBC Christmas Diary', description: 'Christmas wishes and photo memories from our MBC family in the hills of Peermade.' },
  manifest: '/manifest.webmanifest',
}

export const viewport: Viewport = { colorScheme: 'dark', themeColor: '#123b30', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className="bg-background"><body className={`${holidayDisplay.variable} ${notoMalayalam.variable} font-sans antialiased`}>{children}<PwaRegister />{process.env.NODE_ENV === 'production' && <Analytics />}</body></html>
}
