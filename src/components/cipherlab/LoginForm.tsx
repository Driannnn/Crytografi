'use client';

import { useState, type FormEvent } from 'react';
import { signIn } from 'next-auth/react';
import { motion } from 'framer-motion';
import { Lock, Mail, User as UserIcon, Loader2, AlertCircle } from 'lucide-react';

/**
 * Inline login / register form.
 *
 * Renders inside <AuthGate> when the user is anonymous and is trying to
 * access a protected section. Two flows:
 *
 * 1. Credentials (email + password). Register first if needed via
 *    /api/auth/register, then sign in via NextAuth's credentials provider.
 * 2. Google OAuth. Only shown when GOOGLE_CLIENT_ID is configured (we detect
 *    that by hitting /api/auth/providers on mount).
 */
type Mode = 'signin' | 'signup';

interface LoginFormProps {
  // Optional callback fires after a successful sign-in. The default behavior
  // (full page reload via NextAuth) is fine, but the parent can override.
  onSuccess?: () => void;
}

export default function LoginForm({ onSuccess }: LoginFormProps) {
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCredentials = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'signup') {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, name: name.trim() || undefined }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? 'Registration failed');
        }
      }

      // For both signup and signin, finish by signing in via the credentials
      // provider so NextAuth issues the session JWT cookie.
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });
      if (result?.error) {
        throw new Error(result.error === 'CredentialsSignin' ? 'Invalid email or password' : result.error);
      }
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      // Full-page redirect to Google. NextAuth handles the callback at
      // /api/auth/callback/google and bounces us back to the current page.
      await signIn('google', { callbackUrl: window.location.href });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed');
      setGoogleLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="glass-card p-6 sm:p-8 max-w-md w-full mx-auto"
    >
      <div className="text-center mb-6">
        <div className="inline-flex w-12 h-12 rounded-full bg-[rgba(0,240,255,0.1)] items-center justify-center mb-3">
          <Lock className="w-6 h-6 text-[#00f0ff]" />
        </div>
        <h2 className="font-[family-name:var(--font-orbitron)] text-xl font-bold gradient-text">
          {mode === 'signin' ? 'Sign In' : 'Create Account'}
        </h2>
        <p className="text-gray-500 text-xs mt-1 font-[family-name:var(--font-orbitron)] tracking-wider">
          History is only visible to authenticated users
        </p>
      </div>

      <button
        type="button"
        onClick={handleGoogle}
        disabled={googleLoading || loading}
        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 mb-4 rounded-lg border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.03)] text-sm hover:border-[rgba(0,240,255,0.3)] hover:bg-[rgba(0,240,255,0.05)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {googleLoading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <GoogleIcon className="w-4 h-4" />
        )}
        <span className="font-[family-name:var(--font-orbitron)] text-xs tracking-wider uppercase">
          Continue with Google
        </span>
      </button>

      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-px bg-[rgba(255,255,255,0.06)]" />
        <span className="text-[10px] uppercase tracking-widest text-gray-600 font-[family-name:var(--font-orbitron)]">
          or
        </span>
        <div className="flex-1 h-px bg-[rgba(255,255,255,0.06)]" />
      </div>

      <form onSubmit={handleCredentials} className="space-y-3">
        {mode === 'signup' && (
          <Field
            icon={UserIcon}
            type="text"
            placeholder="Display name (optional)"
            value={name}
            onChange={setName}
            disabled={loading}
          />
        )}
        <Field
          icon={Mail}
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={setEmail}
          disabled={loading}
          required
          autoComplete="email"
        />
        <Field
          icon={Lock}
          type="password"
          placeholder={mode === 'signup' ? 'Choose a password (min 8 chars)' : 'Password'}
          value={password}
          onChange={setPassword}
          disabled={loading}
          required
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          minLength={mode === 'signup' ? 8 : undefined}
        />

        {error && (
          <div className="flex items-start gap-2 px-3 py-2 rounded-lg border border-[rgba(255,80,80,0.2)] bg-[rgba(255,80,80,0.05)] text-red-400 text-xs">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || googleLoading}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#00f0ff] text-black font-[family-name:var(--font-orbitron)] text-xs font-bold tracking-widest uppercase hover:bg-[#00d8e6] transition-all disabled:opacity-50 disabled:cursor-not-allowed neon-glow-blue"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {mode === 'signin' ? 'Sign In' : 'Create Account'}
        </button>
      </form>

      <div className="text-center mt-5 text-xs text-gray-500">
        {mode === 'signin' ? (
          <>
            New here?{' '}
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className="text-[#00f0ff] hover:underline font-semibold"
            >
              Create an account
            </button>
          </>
        ) : (
          <>
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError('');
              }}
              className="text-[#00f0ff] hover:underline font-semibold"
            >
              Sign in
            </button>
          </>
        )}
      </div>
    </motion.div>
  );
}

interface FieldProps {
  icon: typeof Lock;
  type: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  required?: boolean;
  autoComplete?: string;
  minLength?: number;
}

function Field({
  icon: Icon,
  type,
  placeholder,
  value,
  onChange,
  disabled,
  required,
  autoComplete,
  minLength,
}: FieldProps) {
  return (
    <div className="relative">
      <Icon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-600" />
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        autoComplete={autoComplete}
        minLength={minLength}
        className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-[rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] text-sm text-white placeholder:text-gray-600 focus:border-[#00f0ff] focus:outline-none focus:ring-1 focus:ring-[#00f0ff] transition-all disabled:opacity-50"
      />
    </div>
  );
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.83z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.83C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}
