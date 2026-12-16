import type { Metadata } from 'next'
import Link from 'next/link'
import { and, eq, sql } from 'drizzle-orm'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { christmasWishes } from '@/lib/db/schema'
import { ShareWish } from './share-wish'

type Props = { params: Promise<{ id: string }> }

async function getWish(id: string) {
  const [wish] = await db.select().from(christmasWishes).where(and(eq(christmasWishes.id, id), eq(christmasWishes.hidden, false), sql`${christmasWishes.reports} < 6`)).limit(1)
  return wish
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const wish = await getWish(id)
  if (!wish) return { title: 'Wish not found | MBC Christmas Diary' }
  const description = `${wish.wish.slice(0, 150)} — ${wish.name}, ${wish.department}, MBC Peermade.`
  const photo = wish.photo === '/mbc-campus.jpg' ? '' : wish.photo
  return { title: `${wish.name}’s Christmas wish | MBC Christmas Diary`, description, openGraph: { title: `${wish.name}’s Christmas wish`, description, ...(photo ? { images: [{ url: photo, alt: `Christmas wish from ${wish.name}` }] } : {}) }, twitter: { card: photo ? 'summary_large_image' : 'summary', title: `${wish.name}’s Christmas wish`, description, ...(photo ? { images: [photo] } : {}) } }
}

export default async function WishPage({ params }: Props) {
  const { id } = await params
  const wish = await getWish(id)
  if (!wish) notFound()
  const photo = wish.photo === '/mbc-campus.jpg' ? '' : wish.photo
  return <main className="shared-wish-page"><Link href="/" className="shared-back">← MBC Christmas Diary</Link><article className="shared-wish-card">{photo && <img src={photo} alt={`${wish.name}’s Christmas memory`} />}<p className="eyebrow">{wish.role} · {wish.department}</p><blockquote>“{wish.wish}”</blockquote><strong>{wish.name}</strong><ShareWish wishId={wish.id} /></article></main>
}
