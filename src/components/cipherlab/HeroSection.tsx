'use client';

import { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Lock, Shield, Cpu } from 'lucide-react';

export default function HeroSection() {
  const fullText = 'Amankan Data Anda dengan Kriptografi';
  const [typedLength, setTypedLength] = useState(0);
  const [showCursor, setShowCursor] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let currentIndex = 0;

    intervalRef.current = setInterval(() => {
      currentIndex++;
      if (currentIndex <= fullText.length) {
        setTypedLength(currentIndex);
      } else {
        if (intervalRef.current) clearInterval(intervalRef.current);
      }
    }, 60);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fullText.length]);

  useEffect(() => {
    const cursorInterval = setInterval(() => {
      setShowCursor((prev) => !prev);
    }, 530);

    return () => clearInterval(cursorInterval);
  }, []);

  const displayedText = fullText.slice(0, typedLength);

  return (
    <section className="relative pt-24 pb-12 px-4 overflow-hidden">
      {/* Background glow effects */}
      <div className="absolute top-20 left-1/4 w-72 h-72 bg-[#00f0ff] rounded-full opacity-[0.03] blur-[100px]" />
      <div className="absolute top-40 right-1/4 w-72 h-72 bg-[#b000ff] rounded-full opacity-[0.03] blur-[100px]" />
      <div className="absolute bottom-0 left-1/2 w-96 h-96 bg-[#00ff41] rounded-full opacity-[0.02] blur-[100px]" />

      <div className="max-w-5xl mx-auto text-center relative z-10">
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[rgba(0,240,255,0.2)] bg-[rgba(0,240,255,0.05)] mb-6"
        >
          <Shield className="w-4 h-4 text-[#00f0ff]" />
          <span className="text-[#00f0ff] text-xs font-[family-name:var(--font-orbitron)] tracking-widest uppercase">
            Platform Enkripsi Canggih
          </span>
        </motion.div>

        {/* Main heading with typing effect */}
        <motion.h1
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-[family-name:var(--font-orbitron)] font-bold mb-6 leading-tight"
        >
          <span className="gradient-text">
            {displayedText}
          </span>
          {showCursor && (
            <span className="text-[#00f0ff] ml-1">|</span>
          )}
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="text-gray-400 text-base sm:text-lg md:text-xl max-w-2xl mx-auto mb-8 leading-relaxed"
        >
          Enkripsi, dekripsi, dan hash data Anda menggunakan algoritma kriptografi standar industri.
          <span className="text-[#00ff41]"> Keamanan tingkat militer</span> di ujung jari Anda.
        </motion.p>

        {/* Feature cards */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto mt-10"
        >
          {[
            { icon: Lock, label: '6 Algoritma', desc: 'Caesar, Vigenère, Rail Fence, AES, DES, SHA-256', color: '#00f0ff' },
            { icon: Shield, label: 'Aman', desc: 'Enkripsi standar industri dengan manajemen kunci yang tepat', color: '#00ff41' },
            { icon: Cpu, label: 'Cepat', desc: 'Enkripsi dan dekripsi instan di browser Anda', color: '#b000ff' },
          ].map((feature, i) => (
            <motion.div
              key={feature.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 + i * 0.1, duration: 0.4 }}
              className="glass-card glass-card-hover p-4 text-center"
            >
              <feature.icon className="w-6 h-6 mx-auto mb-2" style={{ color: feature.color }} />
              <h3 className="font-[family-name:var(--font-orbitron)] text-sm font-semibold text-white mb-1">
                {feature.label}
              </h3>
              <p className="text-gray-500 text-xs">{feature.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
