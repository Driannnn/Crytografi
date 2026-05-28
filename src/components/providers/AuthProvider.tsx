'use client';

import { SessionProvider } from 'next-auth/react';
import type { ReactNode } from 'react';

/**
 * Thin client-component wrapper around NextAuth's SessionProvider.
 *
 * It exists so we can keep `src/app/layout.tsx` a server component (needed
 * for `metadata` export) while still exposing `useSession()` to every
 * descendant via React context.
 */
export default function AuthProvider({ children }: { children: ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>;
}
