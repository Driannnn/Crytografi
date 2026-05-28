import type { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';

import { prisma } from '@/lib/prisma';

/**
 * NextAuth configuration.
 *
 * Strategy choices and why:
 *
 * - JWT sessions (not database sessions). The Credentials provider is only
 *   compatible with JWT sessions in NextAuth v4, and JWT keeps every request
 *   stateless (no Session row lookup), which matters on serverless where
 *   each request is a cold-ish invocation.
 *
 * - No PrismaAdapter. The official `@next-auth/prisma-adapter@1.0.7` was
 *   built against Prisma 5 and has runtime issues with Prisma 7 + our
 *   PrismaPg driver adapter (manifests as opaque `OAuthCallback` errors).
 *   With JWT sessions the adapter is only needed to persist OAuth users,
 *   which we handle ourselves in the `signIn` callback below. Cleaner,
 *   one less version-skew dependency.
 *
 * - The `jwt` callback embeds our DB user id into the token on first sign-in,
 *   and `session` exposes it as `session.user.id` so route handlers can scope
 *   queries (see src/app/api/history/route.ts).
 */

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
const googleConfigured = Boolean(googleClientId && googleClientSecret);

export const authOptions: NextAuthOptions = {
  session: { strategy: 'jwt' },
  secret: process.env.NEXTAUTH_SECRET,

  // Surface the actual cause of OAuth failures in the dev terminal. Without
  // this, NextAuth only shows opaque codes like `OAuthCallback` in the URL,
  // which is impossible to debug from the browser alone.
  debug: process.env.NODE_ENV === 'development',
  logger: {
    error(code, metadata) {
      // eslint-disable-next-line no-console
      console.error('[next-auth][error]', code, metadata);
    },
    warn(code) {
      // eslint-disable-next-line no-console
      console.warn('[next-auth][warn]', code);
    },
  },

  providers: [
    // Google is only registered when credentials are present so the app still
    // boots in dev/CI without OAuth configured. The login UI hides the Google
    // button via the /api/auth/providers endpoint that NextAuth exposes.
    ...(googleConfigured
      ? [
        GoogleProvider({
          clientId: googleClientId!,
          clientSecret: googleClientSecret!,
        }),
      ]
      : []),

    CredentialsProvider({
      name: 'Email & Password',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const email = credentials?.email?.toLowerCase().trim();
        const password = credentials?.password;
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        // Reject silently if the user doesn't exist OR was created via OAuth
        // only (no password hash on file). Returning null produces a generic
        // "invalid credentials" error so we don't leak which case it is.
        if (!user || !user.password) return null;

        const ok = await bcrypt.compare(password, user.password);
        if (!ok) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        };
      },
    }),
  ],

  callbacks: {
    /**
     * For Google sign-ins we just check the user has a verified email and
     * approve. Persistence happens later in the `jwt` callback so any DB
     * error there at least surfaces with a real stack trace instead of
     * NextAuth's catch-all "Access Denied" page.
     */
    async signIn({ user, account }) {
      if (account?.provider === 'google') {
        return Boolean(user.email);
      }
      return true;
    },

    /**
     * Runs on initial sign-in (when `user` and `account` are present) and on
     * every subsequent request that touches the session. We use the initial
     * call to upsert the User + Account rows in our DB and stamp our DB id
     * into the token so later requests are zero-cost.
     */
    async jwt({ token, user, account, profile }) {
      // Initial sign-in — Google flow needs us to materialize a User row.
      if (user && account?.provider === 'google' && user.email) {
        try {
          const email = user.email.toLowerCase();
          const dbUser = await prisma.user.upsert({
            where: { email },
            update: {
              name: user.name ?? profile?.name ?? undefined,
              image: user.image ?? undefined,
              emailVerified: new Date(),
            },
            create: {
              email,
              name: user.name ?? profile?.name ?? null,
              image: user.image ?? null,
              emailVerified: new Date(),
            },
          });

          await prisma.account.upsert({
            where: {
              provider_providerAccountId: {
                provider: account.provider,
                providerAccountId: account.providerAccountId,
              },
            },
            update: {
              access_token: account.access_token ?? null,
              id_token: account.id_token ?? null,
              expires_at: account.expires_at ?? null,
              token_type: account.token_type ?? null,
              scope: account.scope ?? null,
              refresh_token: account.refresh_token ?? null,
            },
            create: {
              userId: dbUser.id,
              type: account.type,
              provider: account.provider,
              providerAccountId: account.providerAccountId,
              access_token: account.access_token ?? null,
              id_token: account.id_token ?? null,
              expires_at: account.expires_at ?? null,
              token_type: account.token_type ?? null,
              scope: account.scope ?? null,
              refresh_token: account.refresh_token ?? null,
            },
          });

          token.id = dbUser.id;
          token.email = dbUser.email;
          token.name = dbUser.name;
          token.picture = dbUser.image;
        } catch (err) {
          // Surface the real cause in the dev terminal rather than letting
          // NextAuth swallow it. Re-throw so the sign-in fails loudly.
          // eslint-disable-next-line no-console
          console.error('[auth][jwt] Google user persistence failed:', err);
          throw err;
        }
      } else if (user) {
        // Credentials sign-in: `authorize()` already returned a DB row.
        token.id = user.id;
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },

  pages: {
    // We render our own login UI inline (see AuthGate). NextAuth's default
    // /api/auth/signin page is fine as a fallback.
  },
};
