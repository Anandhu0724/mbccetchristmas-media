import { createHash } from 'node:crypto'
import { and, desc, eq, gte, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { christmasWishReactions, christmasWishReports, christmasWishes } from '@/lib/db/schema'
import { departments, reactions } from '@/lib/christmas-diary'

export const runtime = 'nodejs'
const blockedTerms = ['fuck', 'shit', 'bitch', 'asshole', 'bastard', 'slut', 'whore', 'nigger', 'faggot']
const validRoles = ['Student', 'Alumni', 'Faculty'] as const
const tokenPattern = /^[a-zA-Z0-9_-]{32,128}$/
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
const tokenHash = (request: Request) => {
  const token = request.headers.get('x-device-token') || ''
  return tokenPattern.test(token) ? createHash('sha256').update(token).digest('hex') : null
}
const isBlocked = (value: string) => blockedTerms.some((term) => new RegExp(`(^|[^\\p{L}\\p{N}])${term}([^\\p{L}\\p{N}]|$)`, 'iu').test(value))
const toClient = (row: typeof christmasWishes.$inferSelect, ownerToken?: string) => ({
  id: row.id, name: row.name, role: row.role, department: row.department,
  year: row.year ?? undefined, batch: row.batch ?? undefined, position: row.position ?? undefined,
  wish: row.wish, photo: row.photo, createdAt: row.createdAt.toISOString(), reactions: row.reactions,
  owned: ownerToken ? row.deviceTokenHash === ownerToken : false, featured: row.featured,
})

export async function GET(request: Request) {
  try {
    const rows = await db.select().from(christmasWishes).where(and(eq(christmasWishes.hidden, false), sql`${christmasWishes.reports} < 6`)).orderBy(desc(christmasWishes.createdAt)).limit(100)
    const owner = tokenHash(request)
    return json(rows.map((row) => toClient(row, owner || undefined)))
  } catch {
    return json({ error: 'The Christmas Wall is temporarily unavailable.' }, 503)
  }
}

export async function POST(request: Request) {
  let payload: Record<string, unknown>
  try { payload = await request.json() } catch { return json({ error: 'Please send a valid wish.' }, 400) }
  const token = tokenHash(request)
  if (!token) return json({ error: 'Please refresh the page and try again.' }, 400)

  if (payload.action === 'create') {
    const name = typeof payload.name === 'string' ? payload.name.trim() : ''
    const wish = typeof payload.wish === 'string' ? payload.wish.trim() : ''
    const role = payload.role
    const department = payload.department
    const photo = typeof payload.photo === 'string' ? payload.photo : '/mbc-campus.jpg'
    if (name.length < 1 || name.length > 80 || wish.length < 1 || wish.length > 600 || !validRoles.includes(role as typeof validRoles[number]) || !departments.includes(department as typeof departments[number])) return json({ error: 'Please check your name, department, and wish (up to 600 characters).' }, 400)
    if (isBlocked(name) || isBlocked(wish)) return json({ error: 'Please keep it kind 🎄' }, 422)
    if (payload.consent !== true) return json({ error: 'Please give permission to display your photo and wish.' }, 400)
    if (photo.length > 900_000 || (!photo.startsWith('data:image/webp;base64,') && !photo.startsWith('/'))) return json({ error: 'Please choose an image under 650 KB.' }, 413)
    const recent = await db.select({ id: christmasWishes.id }).from(christmasWishes).where(and(eq(christmasWishes.deviceTokenHash, token), gte(christmasWishes.createdAt, new Date(Date.now() - 60 * 60 * 1000)))).limit(3)
    if (recent.length >= 3) return json({ error: 'You’ve reached the 3 wishes per hour limit. Please try again later.' }, 429)
    const row = { id: crypto.randomUUID(), name, role: role as string, department: department as string, year: typeof payload.year === 'string' ? payload.year.slice(0, 32) : null, batch: typeof payload.batch === 'string' ? payload.batch.slice(0, 50) : null, position: typeof payload.position === 'string' ? payload.position.slice(0, 60) : null, wish, photo, deviceTokenHash: token }
    const [created] = await db.insert(christmasWishes).values(row).returning()
    return json(toClient(created, token), 201)
  }

  if (payload.action === 'react') {
    const id = typeof payload.id === 'string' ? payload.id : ''
    const reaction = payload.reaction
    if (!id || !reactions.includes(reaction as typeof reactions[number])) return json({ error: 'Choose a valid reaction.' }, 400)
    const [inserted] = await db.insert(christmasWishReactions).values({ wishId: id, deviceTokenHash: token, reaction: reaction as string }).onConflictDoNothing().returning()
    if (!inserted) return json({ ok: true, duplicate: true })
    const [updated] = await db.update(christmasWishes).set({ reactions: sql`jsonb_set(${christmasWishes.reactions}, ARRAY[${reaction as string}], to_jsonb(COALESCE((${christmasWishes.reactions}->>${reaction as string})::int, 0) + 1), true)` }).where(and(eq(christmasWishes.id, id), eq(christmasWishes.hidden, false))).returning({ reactions: christmasWishes.reactions })
    if (!updated) return json({ error: 'Wish not found.' }, 404)
    return json({ ok: true, reactions: updated.reactions })
  }

  if (payload.action === 'report') {
    const id = typeof payload.id === 'string' ? payload.id : ''
    if (!id) return json({ error: 'Wish not found.' }, 404)
    const [inserted] = await db.insert(christmasWishReports).values({ wishId: id, deviceTokenHash: token }).onConflictDoNothing().returning()
    if (!inserted) return json({ ok: true, duplicate: true })
    const [updated] = await db.update(christmasWishes).set({ reports: sql`${christmasWishes.reports} + 1`, hidden: sql`${christmasWishes.reports} + 1 >= 6` }).where(eq(christmasWishes.id, id)).returning({ hidden: christmasWishes.hidden })
    return updated ? json({ ok: true, hidden: updated.hidden }) : json({ error: 'Wish not found.' }, 404)
  }

  if (payload.action === 'edit') {
    const id = typeof payload.id === 'string' ? payload.id : ''
    const wish = typeof payload.wish === 'string' ? payload.wish.trim() : ''
    if (!id || wish.length < 1 || wish.length > 600) return json({ error: 'A wish must be between 1 and 600 characters.' }, 400)
    if (isBlocked(wish)) return json({ error: 'Please keep it kind 🎄' }, 422)
    const [updated] = await db.update(christmasWishes).set({ wish }).where(and(eq(christmasWishes.id, id), eq(christmasWishes.deviceTokenHash, token))).returning()
    return updated ? json(toClient(updated, token)) : json({ error: 'You can only edit a wish from this device.' }, 403)
  }

  if (payload.action === 'delete') {
    const id = typeof payload.id === 'string' ? payload.id : ''
    const [deleted] = await db.delete(christmasWishes).where(and(eq(christmasWishes.id, id), eq(christmasWishes.deviceTokenHash, token))).returning({ id: christmasWishes.id })
    return deleted ? json({ ok: true }) : json({ error: 'You can only delete a wish from this device.' }, 403)
  }

  return json({ error: 'Unsupported wish action.' }, 400)
}
