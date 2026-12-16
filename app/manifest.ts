import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'MBC Christmas Diary',
    short_name: 'MBC Christmas',
    description: 'Share a Christmas wish with the MBC family in Peermade.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0d1f1b',
    theme_color: '#123b30',
    icons: [
      { src: '/mbc-college-crest.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/mbc-college-crest.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
