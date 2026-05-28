'use client';

import { useSession } from 'next-auth/react';
import { motion } from 'framer-motion';
import { Loader2, ShieldAlert } from 'lucide-react';
import LoginForm from './LoginForm';

interface AuthGateProps {
  children: React.ReactNode;
  // Optional copy shown above the login form when blocked. Customize per
  // section ("Sign in to view your history", etc.).
  title?: string;
  description?: string;
}

/**
 * Renders <children> only for authenticated users. Anyone else sees a login
 * form. Loading the session is async (it hits /api/auth/session on mount), so
 * we render a spinner during that brief window to avoid flashing the login
 * form for users who are already signed in.
 */
export default function AuthGate({
  children,
  title = 'Authentication Required',
  description = 'Sign in to access this section.',
}: AuthGateProps) {
  const { status } = useSession();

  if (status === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center py-24 px-4">
        <Loader2 className="w-10 h-10 text-[#00f0ff] animate-spin mb-3" />
        <p className="text-gray-500 text-xs font-[family-name:var(--font-orbitron)] tracking-widest uppercase">
          Verifying session…
        </p>
      </div>
    );
  }

  if (status === 'unauthenticated') {
    return (
      <section className="relative py-12 px-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center mb-8 max-w-md mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[rgba(255,180,0,0.2)] bg-[rgba(255,180,0,0.05)] mb-3">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span className="text-amber-400 text-xs font-[family-name:var(--font-orbitron)] tracking-widest uppercase">
              Restricted
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-[family-name:var(--font-orbitron)] font-bold gradient-text">
            {title}
          </h2>
          <p className="text-gray-500 text-sm mt-2">{description}</p>
        </motion.div>
        <LoginForm />
      </section>
    );
  }

  return <>{children}</>;
}
