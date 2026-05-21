'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Hash, Shield, Eye, LockOpen } from 'lucide-react';
import CaesarVisualizer from './visualizers/CaesarVisualizer';
import VigenereVisualizer from './visualizers/VigenereVisualizer';
import RailFenceVisualizer from './visualizers/RailFenceVisualizer';
import AesVisualizer from './visualizers/AesVisualizer';
import DesVisualizer from './visualizers/DesVisualizer';
import Sha256Visualizer from './visualizers/Sha256Visualizer';

type VizId = 'caesar' | 'vigenere' | 'railfence' | 'aes' | 'des' | 'sha256';
export type VizMode = 'encrypt' | 'decrypt';

const ALGOS: {
  id: VizId;
  name: string;
  short: string;
  desc: string;
  color: string;
  icon: typeof Lock;
}[] = [
  {
    id: 'caesar',
    name: 'Caesar Cipher',
    short: 'Substitusi shift',
    desc: 'Animasi shift per karakter, formula (p + k) mod 26.',
    color: '#00f0ff',
    icon: Lock,
  },
  {
    id: 'vigenere',
    name: 'Vigenère Cipher',
    short: 'Polialfabetik',
    desc: 'Tableau plain–key–shift–cipher dengan kunci yang diulang.',
    color: '#00f0ff',
    icon: Lock,
  },
  {
    id: 'railfence',
    name: 'Rail Fence Cipher',
    short: 'Transposisi zigzag',
    desc: 'Tulis zigzag pada N rel, lalu baca baris demi baris.',
    color: '#00f0ff',
    icon: Lock,
  },
  {
    id: 'aes',
    name: 'AES-256-CBC',
    short: 'Simetris modern',
    desc: 'Pipeline: derive key → IV → CBC chain → format iv:cipher.',
    color: '#00ff41',
    icon: Shield,
  },
  {
    id: 'des',
    name: 'DES (3DES-EDE)',
    short: 'Simetris klasik',
    desc: 'Pipeline 3DES: derive 24B key → IV 8B → 16 Feistel rounds × 3 → CBC chaining.',
    color: '#00ff41',
    icon: Shield,
  },
  {
    id: 'sha256',
    name: 'SHA-256 Hash',
    short: 'Hash satu arah',
    desc: 'UTF-8 → padding → blok 512-bit → digest 256-bit nyata via WebCrypto.',
    color: '#b000ff',
    icon: Hash,
  },
];

export default function VisualizeSection() {
  const [active, setActive] = useState<VizId>('caesar');
  const [mode, setMode] = useState<VizMode>('encrypt');
  const algo = ALGOS.find((a) => a.id === active)!;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-2"
      >
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[rgba(0,240,255,0.3)] bg-[rgba(0,240,255,0.05)]">
          <Eye className="w-3.5 h-3.5 text-[#00f0ff]" />
          <span className="text-[0.7rem] font-[family-name:var(--font-orbitron)] uppercase tracking-widest text-[#00f0ff]">
            Visualize Mode
          </span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-[family-name:var(--font-orbitron)] font-bold gradient-text">
          Visualisasi Algoritma Kriptografi
        </h2>
        <p className="text-sm text-gray-400 max-w-2xl mx-auto">
          Jelajahi langkah demi langkah cara kerja tiap algoritma. Pilih salah satu untuk melihat
          animasi interaktif beserta perhitungan yang mendasarinya.
        </p>
      </motion.div>

      {/* Mode toggle */}
      <div className="flex justify-center">
        <div className="inline-flex p-1 rounded-xl border border-[rgba(0,240,255,0.25)] bg-[rgba(0,240,255,0.04)] gap-1">
          <button
            onClick={() => setMode('encrypt')}
            className={`px-4 sm:px-5 py-2 rounded-lg text-xs font-[family-name:var(--font-orbitron)] uppercase tracking-widest flex items-center gap-2 transition-all ${
              mode === 'encrypt'
                ? 'bg-[rgba(0,240,255,0.15)] text-[#00f0ff] neon-glow-blue border border-[rgba(0,240,255,0.5)]'
                : 'text-gray-400 hover:text-gray-200 border border-transparent'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            Encrypt
          </button>
          <button
            onClick={() => setMode('decrypt')}
            className={`px-4 sm:px-5 py-2 rounded-lg text-xs font-[family-name:var(--font-orbitron)] uppercase tracking-widest flex items-center gap-2 transition-all ${
              mode === 'decrypt'
                ? 'bg-[rgba(0,255,65,0.12)] text-[#7fff9d] neon-glow-green border border-[rgba(0,255,65,0.5)]'
                : 'text-gray-400 hover:text-gray-200 border border-transparent'
            }`}
          >
            <LockOpen className="w-3.5 h-3.5" />
            Decrypt
          </button>
        </div>
      </div>

      {/* Algorithm picker */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {ALGOS.map((a) => {
          const Icon = a.icon;
          const isActive = a.id === active;
          return (
            <button
              key={a.id}
              onClick={() => setActive(a.id)}
              className={`glass-card glass-card-hover p-3 text-left transition-all ${
                isActive ? 'border-[#00f0ff] neon-glow-blue' : ''
              }`}
              style={isActive ? { borderColor: a.color } : undefined}
            >
              <div className="flex items-center gap-2 mb-1">
                <Icon
                  className="w-4 h-4"
                  style={{ color: isActive ? a.color : '#888' }}
                />
                <span
                  className="font-[family-name:var(--font-orbitron)] text-[0.7rem] uppercase tracking-widest"
                  style={{ color: isActive ? a.color : '#bbb' }}
                >
                  {a.name}
                </span>
              </div>
              <div className="text-[0.65rem] text-gray-500">{a.short}</div>
            </button>
          );
        })}
      </div>

      {/* Active visualizer */}
      <motion.div
        key={active}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="glass-card p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-baseline gap-3 border-b border-[rgba(0,240,255,0.1)] pb-3">
          <h3
            className="font-[family-name:var(--font-orbitron)] text-xl font-bold"
            style={{ color: algo.color }}
          >
            {algo.name}
          </h3>
          <p className="text-xs text-gray-400">{algo.desc}</p>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${active}-${mode}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="viz"
          >
            {active === 'caesar' && <CaesarVisualizer mode={mode} />}
            {active === 'vigenere' && <VigenereVisualizer mode={mode} />}
            {active === 'railfence' && <RailFenceVisualizer mode={mode} />}
            {active === 'aes' && <AesVisualizer mode={mode} />}
            {active === 'des' && <DesVisualizer mode={mode} />}
            {active === 'sha256' && <Sha256Visualizer mode={mode} />}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
