import { asc } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { christmasEvents } from '@/lib/db/schema'

export const runtime = 'nodejs'
export async function GET() {
  try {
    const events = await db.select({ id: christmasEvents.id, title: christmasEvents.title, eventDate: christmasEvents.eventDate, venue: christmasEvents.venue }).from(christmasEvents).orderBy(asc(christmasEvents.eventDate)).limit(20)
    return NextResponse.json(events, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Campus events are temporarily unavailable.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
