import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Italiana, Noto_Sans_Malayalam } from 'next/font/google'
import { PwaRegister } from '@/components/pwa-register'
import './globals.css'

const italiana = Italiana({ subsets: ['latin'], weight: '400', variable: '--font-display' })
const notoMalayalam = Noto_Sans_Malayalam({ subsets: ['malayalam'], variable: '--font-malayalam' })

export const metadata: Metadata = {
  title: 'MBC Christmas Diary | Season’s Greetings from Peermade',
  description: 'Share a Christmas wish, frame a memory, and celebrate the season with the MBCCET family in Peermade.',
  icons: { icon: '/mbc-college-crest.png', apple: '/mbc-college-crest.png' },
  openGraph: { title: 'MBC Christmas Diary', description: 'Christmas wishes from our MBC family in the hills of Peermade.', images: ['/mbc-campus.jpg'] },
  manifest: '/manifest.webmanifest',
}

export const viewport: Viewport = { colorScheme: 'dark', themeColor: '#123b30', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className="bg-background"><body className={`${italiana.variable} ${notoMalayalam.variable} font-sans antialiased`}>{children}<PwaRegister />{process.env.NODE_ENV === 'production' && <Analytics />}</body></html>
}
