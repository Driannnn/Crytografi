'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Trash2, Shield, Lock, Unlock, Hash, Database, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useHistoryStore } from '@/lib/history-store';

const algoColors: Record<string, { color: string; bg: string; border: string }> = {
  caesar: { color: '#00f0ff', bg: 'rgba(0, 240, 255, 0.1)', border: 'rgba(0, 240, 255, 0.2)' },
  vigenere: { color: '#00ff41', bg: 'rgba(0, 255, 65, 0.1)', border: 'rgba(0, 255, 65, 0.2)' },
  railfence: { color: '#b000ff', bg: 'rgba(176, 0, 255, 0.1)', border: 'rgba(176, 0, 255, 0.2)' },
  aes: { color: '#00f0ff', bg: 'rgba(0, 240, 255, 0.1)', border: 'rgba(0, 240, 255, 0.2)' },
  des: { color: '#00ff41', bg: 'rgba(0, 255, 65, 0.1)', border: 'rgba(0, 255, 65, 0.2)' },
  sha256: { color: '#b000ff', bg: 'rgba(176, 0, 255, 0.1)', border: 'rgba(176, 0, 255, 0.2)' },
};

const algoNames: Record<string, string> = {
  caesar: 'Caesar',
  vigenere: 'Vigenère',
  railfence: 'Rail Fence',
  aes: 'AES',
  des: 'DES',
  sha256: 'SHA-256',
};

function getActionIcon(action: string) {
  if (action === 'encrypt') return Lock;
  if (action === 'decrypt') return Unlock;
  return Hash;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function HistorySection() {
  const history = useHistoryStore((s) => s.history);
  const isLoading = useHistoryStore((s) => s.isLoading);
  const clearHistory = useHistoryStore((s) => s.clearHistory);
  const fetchHistory = useHistoryStore((s) => s.fetchHistory);
  const { toast } = useToast();

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleDeleteAll = async () => {
    await clearHistory();
    toast({
      title: 'History Cleared',
      description: 'All encryption history has been deleted',
    });
  };

  return (
    <section className="relative py-8 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8"
        >
          <div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[rgba(0,255,65,0.2)] bg-[rgba(0,255,65,0.05)] mb-3">
              <Clock className="w-4 h-4 text-[#00ff41]" />
              <span className="text-[#00ff41] text-xs font-[family-name:var(--font-orbitron)] tracking-widest uppercase">
                Activity Log
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-[family-name:var(--font-orbitron)] font-bold gradient-text">
              Encryption History
            </h2>
            <p className="text-gray-500 text-xs mt-1 font-[family-name:var(--font-orbitron)] tracking-wider">
              Persisted to Supabase · powered by Prisma
            </p>
          </div>
          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <button
                onClick={handleDeleteAll}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[rgba(255,50,50,0.2)] text-red-400 hover:bg-[rgba(255,50,50,0.1)] transition-all text-xs font-[family-name:var(--font-orbitron)] tracking-wider uppercase"
              >
                <Trash2 className="w-4 h-4" />
                Clear All
              </button>
            )}
          </div>
        </motion.div>

        {/* Loading State */}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass-card p-12 text-center"
          >
            <Loader2 className="w-16 h-16 text-[#00f0ff] mx-auto mb-4 animate-spin" />
            <h3 className="font-[family-name:var(--font-orbitron)] text-lg font-semibold text-gray-500 mb-2">
              Loading History...
            </h3>
            <p className="text-gray-600 text-sm max-w-md mx-auto">
              Fetching your encryption history from the database
            </p>
          </motion.div>
        )}

        {/* Empty State */}
        {!isLoading && history.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass-card p-12 text-center"
          >
            <Database className="w-16 h-16 text-gray-700 mx-auto mb-4" />
            <h3 className="font-[family-name:var(--font-orbitron)] text-lg font-semibold text-gray-500 mb-2">
              No History Yet
            </h3>
            <p className="text-gray-600 text-sm max-w-md mx-auto">
              Your encryption and decryption operations will appear here. Go to the Home tab to start encrypting!
            </p>
          </motion.div>
        )}

        {/* History Table */}
        {!isLoading && history.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="glass-card overflow-hidden"
          >
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="cyber-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Input</th>
                    <th>Output</th>
                    <th>Algorithm</th>
                    <th>Action</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence>
                    {history.map((record, index) => {
                      const colors = algoColors[record.algorithm] || algoColors.caesar;
                      const ActionIcon = getActionIcon(record.action);
                      return (
                        <motion.tr
                          key={record.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.03, duration: 0.3 }}
                        >
                          <td className="text-gray-600 font-mono text-xs">{index + 1}</td>
                          <td>
                            <div className="max-w-[200px] truncate text-xs font-mono text-gray-300" title={record.plainText}>
                              {record.plainText}
                            </div>
                          </td>
                          <td>
                            <div className="max-w-[200px] truncate text-xs font-mono" style={{ color: colors.color }} title={record.encryptedText}>
                              {record.encryptedText}
                            </div>
                          </td>
                          <td>
                            <span
                              className="cyber-badge"
                              style={{
                                background: colors.bg,
                                color: colors.color,
                                border: `1px solid ${colors.border}`,
                              }}
                            >
                              {algoNames[record.algorithm] || record.algorithm}
                            </span>
                          </td>
                          <td>
                            <span className={`cyber-badge cyber-badge-${record.action === 'encrypt' ? 'encrypt' : record.action === 'decrypt' ? 'decrypt' : 'hash'}`}>
                              <ActionIcon className="w-3 h-3 mr-1" />
                              {record.action}
                            </span>
                          </td>
                          <td className="text-gray-500 text-xs">{formatDate(record.createdAt)}</td>
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden p-4 space-y-3 max-h-[60vh] overflow-y-auto">
              {history.map((record, index) => {
                const colors = algoColors[record.algorithm] || algoColors.caesar;
                const ActionIcon = getActionIcon(record.action);
                return (
                  <motion.div
                    key={record.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03, duration: 0.3 }}
                    className="p-4 rounded-lg bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.03)]"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className="cyber-badge"
                        style={{
                          background: colors.bg,
                          color: colors.color,
                          border: `1px solid ${colors.border}`,
                        }}
                      >
                        {algoNames[record.algorithm] || record.algorithm}
                      </span>
                      <span className={`cyber-badge cyber-badge-${record.action === 'encrypt' ? 'encrypt' : record.action === 'decrypt' ? 'decrypt' : 'hash'}`}>
                        <ActionIcon className="w-3 h-3 mr-1" />
                        {record.action}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <div>
                        <div className="text-[10px] text-gray-600 uppercase tracking-wider font-[family-name:var(--font-orbitron)]">Input</div>
                        <div className="text-xs text-gray-300 font-mono truncate">{record.plainText}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-gray-600 uppercase tracking-wider font-[family-name:var(--font-orbitron)]">Output</div>
                        <div className="text-xs font-mono truncate" style={{ color: colors.color }}>{record.encryptedText}</div>
                      </div>
                    </div>
                    <div className="text-[10px] text-gray-600 mt-2">{formatDate(record.createdAt)}</div>
                  </motion.div>
                );
              })}
            </div>

            {/* Footer info */}
            <div className="p-4 border-t border-[rgba(0,240,255,0.07)] flex items-center justify-between">
              <span className="text-xs text-gray-600 font-[family-name:var(--font-orbitron)]">
                {history.length} record{history.length !== 1 ? 's' : ''}
              </span>
              <Shield className="w-4 h-4 text-gray-700" />
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
