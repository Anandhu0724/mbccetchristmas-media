import { boolean, integer, jsonb, pgTable, text, timestamp, primaryKey } from 'drizzle-orm/pg-core'

export type ReactionCounts = Record<'🎄' | '❤️' | '🎅' | '✨', number>

export const christmasWishes = pgTable('christmas_wishes', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  role: text('role').notNull(),
  department: text('department').notNull(),
  year: text('year'),
  batch: text('batch'),
  position: text('position'),
  wish: text('wish').notNull(),
  photo: text('photo').notNull().default('/mbc-campus.jpg'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  reactions: jsonb('reactions').$type<ReactionCounts>().notNull().default({ '🎄': 0, '❤️': 0, '🎅': 0, '✨': 0 }),
  deviceTokenHash: text('device_token_hash').notNull(),
  reports: integer('reports').notNull().default(0),
  hidden: boolean('hidden').notNull().default(false),
  featured: boolean('featured').notNull().default(false),
})

export const christmasWishReactions = pgTable('christmas_wish_reactions', {
  wishId: text('wish_id').notNull(),
  deviceTokenHash: text('device_token_hash').notNull(),
  reaction: text('reaction').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [primaryKey({ columns: [table.wishId, table.deviceTokenHash, table.reaction] })])

export const christmasEvents = pgTable('christmas_events', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  eventDate: timestamp('event_date', { withTimezone: true }).notNull(),
  venue: text('venue').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const christmasWishReports = pgTable('christmas_wish_reports', {
  wishId: text('wish_id').notNull(),
  deviceTokenHash: text('device_token_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [primaryKey({ columns: [table.wishId, table.deviceTokenHash] })])
