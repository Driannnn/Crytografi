import NextAuth from 'next-auth';
import { authOptions } from '@/lib/auth';

// NextAuth's catch-all handler. App Router exposes the same handler for both
// GET and POST (sign-in form posts, callback redirects, CSRF, etc.).
const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
