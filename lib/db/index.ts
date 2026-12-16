import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const connectionString = process.env.DATABASE_URL
if (!connectionString) throw new Error('DATABASE_URL is required to access the Christmas Wall database.')

const globalForPool = globalThis as typeof globalThis & { christmasPool?: Pool }
export const pool = globalForPool.christmasPool ?? new Pool({ connectionString, max: 5 })
if (process.env.NODE_ENV !== 'production') globalForPool.christmasPool = pool
export const db = drizzle(pool, { schema })
