import 'next-auth';
import 'next-auth/jwt';

// Extend NextAuth's built-in types so `session.user.id` and `token.id` are
// strongly typed wherever we read them.
declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string;
  }
}
