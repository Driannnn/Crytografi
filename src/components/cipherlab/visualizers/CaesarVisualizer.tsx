'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import StepPlayer from './StepPlayer';

type Mode = 'encrypt' | 'decrypt';

function shiftCharIndex(
  char: string,
  shift: number
): { idx: number; newIdx: number; isAlpha: boolean; isUpper: boolean } {
  const code = char.charCodeAt(0);
  if (code >= 65 && code <= 90) {
    const idx = code - 65;
    return { idx, newIdx: (idx + shift + 26 * 26) % 26, isAlpha: true, isUpper: true };
  }
  if (code >= 97 && code <= 122) {
    const idx = code - 97;
    return { idx, newIdx: (idx + shift + 26 * 26) % 26, isAlpha: true, isUpper: false };
  }
  return { idx: -1, newIdx: -1, isAlpha: false, isUpper: false };
}

interface Props {
  mode?: Mode;
}

export default function CaesarVisualizer({ mode = 'encrypt' }: Props) {
  // Default text differs per mode for a sensible demo. Parent VisualizeSection
  // remounts via a per-mode key, so initial state is enough.
  const [text, setText] = useState(mode === 'encrypt' ? 'HELLO' : 'KHOOR');
  const [shift, setShift] = useState(3);
  const [step, setStep] = useState(0);

  const chars = useMemo(() => text.split(''), [text]);
  const total = chars.length + 1;

  const normShift = ((shift % 26) + 26) % 26;
  // For decrypt, the effective shift is -k mod 26
  const effectiveShift = mode === 'encrypt' ? normShift : (26 - normShift) % 26;

  const transformed = useMemo(() => {
    return chars.map((c) => {
      const info = shiftCharIndex(c, effectiveShift);
      if (!info.isAlpha) return c;
      const baseAlpha = info.isUpper ? 65 : 97;
      return String.fromCharCode(info.newIdx + baseAlpha);
    });
  }, [chars, effectiveShift]);

  const goto = (s: number) => setStep(s);

  const activeIndex = step === 0 ? -1 : step - 1;
  const completed = step >= total - 1 ? chars.length : step;

  const focusInfo = activeIndex >= 0 ? shiftCharIndex(chars[activeIndex], effectiveShift) : null;
  const focusChar = activeIndex >= 0 ? chars[activeIndex] : '';
  const focusCipher = activeIndex >= 0 ? transformed[activeIndex] : '';

  const isEnc = mode === 'encrypt';
  const labelIn = isEnc ? 'Plain' : 'Cipher';
  const labelOut = isEnc ? 'Cipher' : 'Plain';
  const formula = isEnc ? 'c = (p + k) mod 26' : 'p = (c − k + 26) mod 26';

  return (
    <div className="space-y-6">
      {/* Inputs */}
      <div className="grid sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2 space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">
            {isEnc ? 'Plaintext' : 'Ciphertext'}
          </label>
          <input
            value={text}
            maxLength={20}
            onChange={(e) => {
              setText(e.target.value);
              setStep(0);
            }}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
            placeholder={isEnc ? 'HELLO' : 'KHOOR'}
          />
          <p className="text-[0.65rem] text-gray-500">Maks 20 karakter agar visual tetap rapi.</p>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">Shift (k)</label>
          <input
            type="number"
            value={shift}
            onChange={(e) => {
              setShift(Number(e.target.value) || 0);
              setStep(0);
            }}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
          <p className="text-[0.65rem] text-gray-500">
            k normalisasi: {normShift}{' '}
            {!isEnc && <span className="text-[#dba9ff]">· efektif −{normShift}</span>}
          </p>
        </div>
      </div>

      {/* Player */}
      <StepPlayer
        step={step}
        total={total}
        onChange={goto}
        label={`Caesar Cipher · ${isEnc ? 'Enkripsi' : 'Dekripsi'}`}
        description={
          isEnc
            ? 'Tiap karakter alfabet digeser k posisi searah. Non-alfabet dilewati apa adanya.'
            : 'Tiap karakter cipher digeser balik k posisi (mundur) untuk memulihkan plaintext.'
        }
      />

      {/* Input row */}
      <div>
        <div className="viz-label mb-2">{labelIn}</div>
        <div className="flex flex-wrap gap-1.5">
          {chars.map((c, i) => (
            <motion.div
              key={i}
              className={`viz-cell w-11 h-11 rounded-md border flex items-center justify-center transition-all ${i === activeIndex
                  ? 'border-[#00f0ff] bg-[rgba(0,240,255,0.18)] neon-glow-blue text-white'
                  : i < completed
                    ? 'border-[rgba(0,255,65,0.45)] bg-[rgba(0,255,65,0.08)] text-[#7fff9d]'
                    : 'border-[rgba(0,240,255,0.18)] text-gray-200'
                }`}
              animate={i === activeIndex ? { scale: [1, 1.1, 1] } : { scale: 1 }}
              transition={{ duration: 0.3 }}
            >
              {c === ' ' ? '␣' : c}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Math focus card */}
      {focusInfo && (
        <motion.div
          key={activeIndex}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4 space-y-2"
        >
          {focusInfo.isAlpha ? (
            <div className="font-mono text-base space-y-1.5 tracking-wide">
              <div className="viz-label">Perhitungan</div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[#9dfaff] font-semibold text-lg">{focusChar}</span>
                <span className="text-gray-300">→ index {focusInfo.idx}</span>
                <span className="text-gray-300">{isEnc ? `+ k(${normShift})` : `− k(${normShift})`}</span>
                <span className="text-gray-300">mod 26</span>
                <span className="text-gray-300">=</span>
                <span className="text-[#7fff9d] font-semibold">{focusInfo.newIdx}</span>
                <span className="text-gray-300">→</span>
                <span className="text-[#7fff9d] font-semibold text-lg">{focusCipher}</span>
              </div>
              <div className="text-sm text-gray-300">
                Rumus: <span className="text-[#9dfaff] font-semibold">{formula}</span>
              </div>
            </div>
          ) : (
            <div className="font-mono text-base">
              <span className="text-[#dba9ff] font-semibold">{focusChar === ' ' ? '␣ (spasi)' : focusChar}</span>
              <span className="text-gray-300"> · non-alfabet → output sama</span>
            </div>
          )}
        </motion.div>
      )}

      {/* Output row */}
      <div>
        <div className="viz-label mb-2">{labelOut}</div>
        <div className="flex flex-wrap gap-1.5">
          {chars.map((c, i) => (
            <motion.div
              key={i}
              className={`viz-cell w-11 h-11 rounded-md border flex items-center justify-center ${i < completed
                  ? 'border-[#00ff41] bg-[rgba(0,255,65,0.12)] text-[#7fff9d] neon-glow-green'
                  : 'border-dashed border-[rgba(0,240,255,0.15)] text-gray-600'
                }`}
              animate={i === activeIndex ? { scale: [0.7, 1.15, 1], opacity: [0, 1, 1] } : {}}
              transition={{ duration: 0.4 }}
            >
              {i < completed ? (transformed[i] === ' ' ? '␣' : transformed[i]) : '·'}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Final */}
      {step >= total - 1 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-card p-4 border border-[#00ff41]"
        >
          <div className="viz-label mb-2">Hasil akhir</div>
          <div className="font-mono text-xl break-all tracking-wider">
            <span className="text-gray-200">{text}</span>
            <span className="text-[#9dfaff] mx-2 font-bold">→</span>
            <span className="text-[#7fff9d] font-semibold">{transformed.join('')}</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}
