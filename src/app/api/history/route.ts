import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET all history records
export async function GET() {
  try {
    const records = await prisma.cryptoHistory.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(records);
  } catch (error) {
    console.error('Failed to fetch history:', error);
    return NextResponse.json(
      { error: 'Failed to fetch history' },
      { status: 500 }
    );
  }
}

// POST a new history record
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { plainText, encryptedText, algorithm, action, key } = body;

    if (!plainText || !encryptedText || !algorithm || !action) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const record = await prisma.cryptoHistory.create({
      data: {
        plainText,
        encryptedText,
        algorithm,
        action,
        key: key || null,
      },
    });

    return NextResponse.json(record, { status: 201 });
  } catch (error) {
    console.error('Failed to create history record:', error);
    return NextResponse.json(
      { error: 'Failed to create history record' },
      { status: 500 }
    );
  }
}

// DELETE all history records
export async function DELETE() {
  try {
    await prisma.cryptoHistory.deleteMany();
    return NextResponse.json({ message: 'History cleared' });
  } catch (error) {
    console.error('Failed to clear history:', error);
    return NextResponse.json(
      { error: 'Failed to clear history' },
      { status: 500 }
    );
  }
}
