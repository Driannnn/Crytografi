'use client';

import { useState } from 'react';
import { Shield, Menu, X, LogOut, User as UserIcon, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { signOut, useSession } from 'next-auth/react';

interface NavbarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const tabs = [
  { id: 'home', label: 'Home' },
  { id: 'visualize', label: 'Visualize' },
  { id: 'about', label: 'About' },
  { id: 'history', label: 'History' },
];

export default function Navbar({ activeTab, onTabChange }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { data: session, status } = useSession();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass-card border-b border-[rgba(0,240,255,0.1)]" style={{ borderRadius: 0 }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => onTabChange('home')}>
            <Shield className="w-7 h-7 text-[#00f0ff]" />
            <span className="font-[family-name:var(--font-orbitron)] text-xl font-bold neon-text-blue tracking-wider">
              CipherLab
            </span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`relative px-5 py-2 font-[family-name:var(--font-orbitron)] text-xs font-semibold tracking-widest uppercase transition-all duration-300 rounded-lg ${
                  activeTab === tab.id
                    ? 'text-[#00f0ff] bg-[rgba(0,240,255,0.1)]'
                    : 'text-gray-400 hover:text-[#00f0ff] hover:bg-[rgba(0,240,255,0.05)]'
                }`}
              >
                {tab.label}
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#00f0ff]"
                    style={{ boxShadow: '0 0 8px #00f0ff' }}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
              </button>
            ))}
          </div>

          {/* Auth widget (desktop) + mobile menu toggle */}
          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-2">
              <AuthWidget
                status={status}
                userEmail={session?.user?.email}
                userName={session?.user?.name}
                onLogin={() => onTabChange('history')}
              />
            </div>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden text-[#00f0ff] p-2 hover:bg-[rgba(0,240,255,0.1)] rounded-lg transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden border-t border-[rgba(0,240,255,0.1)] overflow-hidden"
          >
            <div className="px-4 py-3 space-y-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    onTabChange(tab.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`block w-full text-left px-4 py-3 font-[family-name:var(--font-orbitron)] text-xs font-semibold tracking-widest uppercase rounded-lg transition-all duration-300 ${
                    activeTab === tab.id
                      ? 'text-[#00f0ff] bg-[rgba(0,240,255,0.1)]'
                      : 'text-gray-400 hover:text-[#00f0ff] hover:bg-[rgba(0,240,255,0.05)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              <div className="pt-2 border-t border-[rgba(0,240,255,0.07)]">
                <AuthWidget
                  status={status}
                  userEmail={session?.user?.email}
                  userName={session?.user?.name}
                  onLogin={() => {
                    onTabChange('history');
                    setMobileMenuOpen(false);
                  }}
                  fullWidth
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

interface AuthWidgetProps {
  status: 'loading' | 'authenticated' | 'unauthenticated';
  userEmail?: string | null;
  userName?: string | null;
  onLogin: () => void;
  fullWidth?: boolean;
}

// Compact auth indicator: spinner while loading, user pill + sign-out when
// authenticated, "Sign in" CTA otherwise. The CTA just routes to the History
// tab where AuthGate renders the full LoginForm.
function AuthWidget({ status, userEmail, userName, onLogin, fullWidth }: AuthWidgetProps) {
  if (status === 'loading') {
    return (
      <div className={`flex items-center gap-2 px-3 py-2 text-xs text-gray-500 ${fullWidth ? 'w-full justify-center' : ''}`}>
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      </div>
    );
  }

  if (status === 'authenticated') {
    const label = userName || userEmail || 'Account';
    return (
      <div className={`flex items-center gap-2 ${fullWidth ? 'w-full' : ''}`}>
        <div
          className={`flex items-center gap-2 px-3 py-2 rounded-lg border border-[rgba(0,240,255,0.15)] bg-[rgba(0,240,255,0.05)] ${fullWidth ? 'flex-1' : ''}`}
          title={userEmail ?? undefined}
        >
          <UserIcon className="w-3.5 h-3.5 text-[#00f0ff] flex-shrink-0" />
          <span className="text-xs text-[#00f0ff] font-[family-name:var(--font-orbitron)] tracking-wider truncate max-w-[140px]">
            {label}
          </span>
        </div>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: '/' })}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[rgba(255,80,80,0.2)] text-red-400 hover:bg-[rgba(255,80,80,0.08)] transition-all text-xs font-[family-name:var(--font-orbitron)] tracking-wider uppercase"
          aria-label="Sign out"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onLogin}
      className={`flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#00f0ff] text-black hover:bg-[#00d8e6] transition-all text-xs font-[family-name:var(--font-orbitron)] font-bold tracking-widest uppercase neon-glow-blue ${fullWidth ? 'w-full' : ''}`}
    >
      <UserIcon className="w-3.5 h-3.5" />
      Sign in
    </button>
  );
}
