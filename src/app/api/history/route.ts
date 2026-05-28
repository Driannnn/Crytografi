import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * History endpoints are scoped to the signed-in user. We reject anonymous
 * requests with 401 and the API never returns rows belonging to other users.
 *
 * `getServerSession(authOptions)` reads the JWT cookie that NextAuth set
 * during sign-in; on serverless this stays cheap because we use JWT sessions
 * (no DB round-trip).
 */
async function requireUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
}

// GET history records belonging to the current user.
export async function GET() {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const records = await prisma.cryptoHistory.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(records);
  } catch (error) {
    console.error('Failed to fetch history:', error);
    return NextResponse.json({ error: 'Failed to fetch history' }, { status: 500 });
  }
}

// POST a new history record for the current user.
export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { plainText, encryptedText, algorithm, action, key } = body;

    if (!plainText || !encryptedText || !algorithm || !action) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const record = await prisma.cryptoHistory.create({
      data: {
        plainText,
        encryptedText,
        algorithm,
        action,
        key: key || null,
        userId,
      },
    });

    return NextResponse.json(record, { status: 201 });
  } catch (error) {
    console.error('Failed to create history record:', error);
    return NextResponse.json({ error: 'Failed to create history record' }, { status: 500 });
  }
}

// DELETE all history records for the current user. We deliberately scope to
// the current user so one user can never wipe another user's history.
export async function DELETE() {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    await prisma.cryptoHistory.deleteMany({ where: { userId } });
    return NextResponse.json({ message: 'History cleared' });
  } catch (error) {
    console.error('Failed to clear history:', error);
    return NextResponse.json({ error: 'Failed to clear history' }, { status: 500 });
  }
}
