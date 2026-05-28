'use client';

import { useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import MatrixBackground from '@/components/cipherlab/MatrixBackground';
import Navbar from '@/components/cipherlab/Navbar';
import HeroSection from '@/components/cipherlab/HeroSection';
import CryptoForm from '@/components/cipherlab/CryptoForm';
import AboutSection from '@/components/cipherlab/AboutSection';
import HistorySection from '@/components/cipherlab/HistorySection';
import VisualizeSection from '@/components/cipherlab/VisualizeSection';
import Footer from '@/components/cipherlab/Footer';
import AuthGate from '@/components/cipherlab/AuthGate';

type TabType = 'home' | 'visualize' | 'about' | 'history';

const pageVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
};

export default function CipherLabPage() {
  const [activeTab, setActiveTab] = useState<TabType>('home');
  const [historyKey, setHistoryKey] = useState(0);

  const handleOperationComplete = useCallback(() => {
    setHistoryKey((prev) => prev + 1);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#0a0a0f] text-white relative">
      {/* Matrix Rain Background */}
      <MatrixBackground />

      {/* Navigation */}
      <Navbar activeTab={activeTab} onTabChange={(t) => setActiveTab(t as TabType)} />

      {/* Main Content */}
      <main className="flex-1 relative z-10 pt-16">
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              key="home"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.3 }}
            >
              <HeroSection />
              <CryptoForm onOperationComplete={handleOperationComplete} />
            </motion.div>
          )}
          {activeTab === 'visualize' && (
            <motion.div
              key="visualize"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.3 }}
            >
              <VisualizeSection />
            </motion.div>
          )}
          {activeTab === 'about' && (
            <motion.div
              key="about"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.3 }}
            >
              <AboutSection />
            </motion.div>
          )}
          {activeTab === 'history' && (
            <motion.div
              key="history"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.3 }}
            >
              <AuthGate
                title="History Locked"
                description="Sign in with Google or your email to view your encryption history."
              >
                <HistorySection key={historyKey} />
              </AuthGate>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
