import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Italiana, Mountains_of_Christmas, Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'

const italiana = Italiana({ subsets: ['latin'], weight: '400', variable: '--font-display' })
const mountains = Mountains_of_Christmas({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-holiday' })
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-body' })

export const metadata: Metadata = {
  title: 'MBC Christmas Diary | Season’s Greetings from Peermade',
  description: 'Share a Christmas wish, frame a memory, and celebrate the season with the MBCCET family in Peermade.',
  icons: { icon: '/mbc-logo.png', apple: '/mbc-logo.png' },
  openGraph: { title: 'MBC Christmas Diary', description: 'Christmas wishes from our MBC family in the hills of Peermade.', images: ['/mbc-campus.jpg'] },
}

export const viewport: Viewport = { colorScheme: 'dark', themeColor: '#120806', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className="bg-background"><body className={`${italiana.variable} ${mountains.variable} ${jakarta.variable} antialiased`}>{children}{process.env.NODE_ENV === 'production' && <Analytics />}</body></html>
}
