import { PrismaClient } from '@prisma/client'

// A singleton PrismaClient instance for the entire application.
//
// Why a singleton? PrismaClient manages a connection pool to your database.
// Creating a new instance on every request would open hundreds of pools
// and exhaust PostgreSQL's connection limit very quickly.
//
// By creating one instance here and exporting it, every route file imports
// the same instance — one pool, shared across the whole app.

const db = new PrismaClient()

export default db
