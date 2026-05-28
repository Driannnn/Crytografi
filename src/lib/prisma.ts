import { PrismaPg } from '@prisma/adapter-pg';
// Prisma 7's generated client splits server/edge entrypoints. We want the
// Node.js client, which lives at `client.ts` (not a barrel index).
import { PrismaClient } from '@/generated/prisma/client';

// Prisma 7 removed the built-in connection URL on PrismaClient. The runtime
// connection now flows through a driver adapter. We use node-postgres against
// the Supabase transaction pooler (DATABASE_URL).
//
// The pooler hostname (aws-0-<region>.pooler.supabase.com) resolves over IPv4,
// unlike the raw `db.<ref>.supabase.co` host which is IPv6-only on the free
// tier and unreachable from many Indonesian networks.
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is not set. Check your .env file.');
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
