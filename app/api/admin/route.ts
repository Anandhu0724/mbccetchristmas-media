import { timingSafeEqual } from 'node:crypto'
import { asc, desc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { christmasEvents, christmasWishes } from '@/lib/db/schema'

export const runtime = 'nodejs'
const response = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
const attempts = new Map<string, { count: number; resetAt: number }>()
function authorized(request: Request) {
  const expected = process.env.MBC_ADMIN_PIN
  const supplied = request.headers.get('x-admin-pin') || ''
  if (!expected || expected.length < 6 || supplied.length !== expected.length) return false
  const now = Date.now(); const address = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  const record = attempts.get(address)
  if (record && record.resetAt > now && record.count >= 10) return false
  if (!timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))) {
    if (!record || record.resetAt <= now) attempts.set(address, { count: 1, resetAt: now + 15 * 60_000 })
    else attempts.set(address, { ...record, count: record.count + 1 })
    return false
  }
  attempts.delete(address)
  return true
}

export async function GET(request: Request) {
  if (!authorized(request)) return response({ error: process.env.MBC_ADMIN_PIN ? 'Incorrect PIN.' : 'Admin access is not configured yet.' }, 401)
  try {
    const [wishes, events] = await Promise.all([
      db.select().from(christmasWishes).orderBy(desc(christmasWishes.createdAt)).limit(300),
      db.select().from(christmasEvents).orderBy(asc(christmasEvents.eventDate)),
    ])
    return response({ wishes, events })
  } catch { return response({ error: 'The admin dashboard is temporarily unavailable.' }, 503) }
}

export async function POST(request: Request) {
  if (!authorized(request)) return response({ error: process.env.MBC_ADMIN_PIN ? 'Incorrect PIN.' : 'Admin access is not configured yet.' }, 401)
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return response({ error: 'Invalid request.' }, 400) }
  const action = body.action
  if (action === 'wish') {
    const id = typeof body.id === 'string' ? body.id : ''
    if (!id) return response({ error: 'Select a wish.' }, 400)
    if (body.operation === 'delete') await db.delete(christmasWishes).where(eq(christmasWishes.id, id))
    else if (body.operation === 'hide') await db.update(christmasWishes).set({ hidden: body.value === true }).where(eq(christmasWishes.id, id))
    else if (body.operation === 'feature') await db.update(christmasWishes).set({ featured: body.value === true }).where(eq(christmasWishes.id, id))
    else return response({ error: 'Choose a valid moderation action.' }, 400)
    return response({ ok: true })
  }
  if (action === 'event') {
    if (body.operation === 'delete' && typeof body.id === 'string') {
      await db.delete(christmasEvents).where(eq(christmasEvents.id, body.id)); return response({ ok: true })
    }
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    const venue = typeof body.venue === 'string' ? body.venue.trim() : ''
    const eventDate = typeof body.eventDate === 'string' ? new Date(body.eventDate) : new Date('invalid')
    if (title.length < 1 || title.length > 100 || venue.length < 1 || venue.length > 120 || Number.isNaN(eventDate.getTime())) return response({ error: 'Add a title, date, and venue.' }, 400)
    await db.insert(christmasEvents).values({ id: crypto.randomUUID(), title, venue, eventDate })
    return response({ ok: true }, 201)
  }
  return response({ error: 'Unsupported admin action.' }, 400)
}
