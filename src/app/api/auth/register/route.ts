import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';

import { prisma } from '@/lib/prisma';

// Minimal email shape check. We don't need RFC-perfect validation here; the
// real test is whether the user can sign back in afterwards.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LEN = 8;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { name, email, password } = (body ?? {}) as {
    name?: string;
    email?: string;
    password?: string;
  };

  const normalizedEmail = email?.toLowerCase().trim();
  if (!normalizedEmail || !EMAIL_RE.test(normalizedEmail)) {
    return NextResponse.json({ error: 'A valid email is required' }, { status: 400 });
  }
  if (!password || password.length < MIN_PASSWORD_LEN) {
    return NextResponse.json(
      { error: `Password must be at least ${MIN_PASSWORD_LEN} characters` },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) {
    // If the existing account has no password, it was created via Google.
    // Tell the user to sign in with that provider rather than registering.
    if (!existing.password) {
      return NextResponse.json(
        { error: 'This email is registered with Google. Sign in with Google instead.' },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
  }

  // bcrypt cost 10 is the standard default; ~50ms on commodity hardware.
  const hash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      email: normalizedEmail,
      name: name?.trim() || null,
      password: hash,
    },
    select: { id: true, email: true, name: true },
  });

  return NextResponse.json({ user }, { status: 201 });
}
