'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import StepPlayer from './StepPlayer';

type Mode = 'encrypt' | 'decrypt';

interface Props {
  mode?: Mode;
}

export default function VigenereVisualizer({ mode = 'encrypt' }: Props) {
  // Parent remounts per mode (key={`${active}-${mode}`}), so initial state is enough.
  const [text, setText] = useState(mode === 'encrypt' ? 'ATTACKATDAWN' : 'LXFOPVEFRNHR');
  const [key, setKey] = useState('LEMON');
  const [step, setStep] = useState(0);

  const chars = useMemo(() => text.split(''), [text]);
  const total = chars.length + 1;

  const keyValid = /^[a-zA-Z]+$/.test(key) && key.length > 0;
  const keyUpper = key.toUpperCase();

  const isEnc = mode === 'encrypt';

  // Build per-position info
  const cells = useMemo(() => {
    const out: {
      char: string;
      isAlpha: boolean;
      isUpper: boolean;
      keyChar?: string;
      shift?: number;
      cipher?: string;
    }[] = [];
    let keyIdx = 0;
    for (const c of chars) {
      const code = c.charCodeAt(0);
      if ((code >= 65 && code <= 90) || (code >= 97 && code <= 122)) {
        const isUpper = code >= 65 && code <= 90;
        const base = isUpper ? 65 : 97;
        const p = code - base;
        if (!keyValid) {
          out.push({ char: c, isAlpha: true, isUpper });
          continue;
        }
        const keyChar = keyUpper[keyIdx % keyUpper.length];
        const shift = keyChar.charCodeAt(0) - 65;
        const transformed = isEnc
          ? ((p + shift) % 26 + 26) % 26
          : ((p - shift) % 26 + 26) % 26;
        const cipher = String.fromCharCode(transformed + base);
        out.push({ char: c, isAlpha: true, isUpper, keyChar, shift, cipher });
        keyIdx++;
      } else {
        out.push({ char: c, isAlpha: false, isUpper: false });
      }
    }
    return out;
  }, [chars, keyUpper, keyValid, isEnc]);

  const activeIndex = step === 0 ? -1 : step - 1;
  const completed = step >= total ? chars.length : step;
  const focus = activeIndex >= 0 ? cells[activeIndex] : null;

  const labelIn = isEnc ? 'Plain' : 'Cipher';
  const labelOut = isEnc ? 'Cipher' : 'Plain';
  const formula = isEnc ? 'c = (p + k) mod 26' : 'p = (c − k + 26) mod 26';

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2 space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">
            {isEnc ? 'Plaintext' : 'Ciphertext'}
          </label>
          <input
            value={text}
            maxLength={24}
            onChange={(e) => {
              setText(e.target.value);
              setStep(0);
            }}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">Keyword</label>
          <input
            value={key}
            maxLength={12}
            onChange={(e) => {
              setKey(e.target.value);
              setStep(0);
            }}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
          {!keyValid && <p className="text-[0.65rem] text-[#ff6b35]">Hanya huruf A–Z.</p>}
        </div>
      </div>

      <StepPlayer
        step={step}
        total={total}
        onChange={setStep}
        label={`Vigenère Cipher · ${isEnc ? 'Enkripsi' : 'Dekripsi'}`}
        description={
          isEnc
            ? 'Tiap huruf di-shift sesuai huruf kunci yang berulang. Non-alfabet tidak menghabiskan kunci.'
            : 'Tiap huruf cipher dikurangi shift huruf kunci untuk memulihkan plaintext.'
        }
      />

      {/* Tableau */}
      <div className="overflow-x-auto">
        <table className="cyber-table" style={{ minWidth: chars.length * 50 + 120 }}>
          <tbody>
            <tr>
              <th className="text-left viz-label">{labelIn}</th>
              {cells.map((cell, i) => (
                <td key={i} className="!p-1 text-center">
                  <div
                    className={`viz-cell w-11 h-11 rounded-md border flex items-center justify-center ${
                      i === activeIndex
                        ? 'border-[#00f0ff] bg-[rgba(0,240,255,0.18)] neon-glow-blue text-white'
                        : i < completed
                        ? 'border-[rgba(0,255,65,0.35)] text-[#dde7ff]'
                        : 'border-[rgba(0,240,255,0.18)] text-gray-300'
                    }`}
                  >
                    {cell.char === ' ' ? '␣' : cell.char}
                  </div>
                </td>
              ))}
            </tr>
            <tr>
              <th className="text-left viz-label">Key</th>
              {cells.map((cell, i) => (
                <td key={i} className="!p-1 text-center">
                  <div
                    className={`viz-cell w-11 h-11 rounded-md border flex items-center justify-center ${
                      cell.isAlpha && cell.keyChar
                        ? i === activeIndex
                          ? 'border-[#b000ff] bg-[rgba(176,0,255,0.2)] neon-glow-purple text-[#dba9ff]'
                          : 'border-[rgba(176,0,255,0.35)] text-[#dba9ff]'
                        : 'border-dashed border-[rgba(0,240,255,0.1)] text-gray-600'
                    }`}
                  >
                    {cell.keyChar ?? '·'}
                  </div>
                </td>
              ))}
            </tr>
            <tr>
              <th className="text-left viz-label">Shift</th>
              {cells.map((cell, i) => (
                <td key={i} className="!p-1 text-center">
                  <div
                    className={`viz-num w-11 h-11 flex items-center justify-center text-sm font-semibold ${
                      cell.shift !== undefined ? 'text-gray-200' : 'text-gray-600'
                    }`}
                  >
                    {cell.shift !== undefined ? `${isEnc ? '+' : '−'}${cell.shift}` : '·'}
                  </div>
                </td>
              ))}
            </tr>
            <tr>
              <th className="text-left viz-label">{labelOut}</th>
              {cells.map((cell, i) => (
                <td key={i} className="!p-1 text-center">
                  <motion.div
                    animate={i === activeIndex ? { scale: [0.7, 1.15, 1] } : {}}
                    transition={{ duration: 0.4 }}
                    className={`viz-cell w-11 h-11 rounded-md border flex items-center justify-center ${
                      i < completed
                        ? 'border-[#00ff41] bg-[rgba(0,255,65,0.12)] text-[#7fff9d] neon-glow-green'
                        : 'border-dashed border-[rgba(0,240,255,0.12)] text-gray-600'
                    }`}
                  >
                    {i < completed ? cell.cipher ?? cell.char : '·'}
                  </motion.div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Focus formula */}
      {focus && focus.isAlpha && focus.keyChar && (
        <motion.div
          key={activeIndex}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4 font-mono text-base space-y-1.5 tracking-wide"
        >
          <div className="viz-label">Perhitungan</div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[#9dfaff] font-semibold text-lg">{focus.char}</span>
            <span className="text-gray-300">{isEnc ? '+' : '−'}</span>
            <span className="text-[#dba9ff] font-semibold text-lg">{focus.keyChar}</span>
            <span className="text-gray-300">
              → ({focus.char.toUpperCase().charCodeAt(0) - 65} {isEnc ? '+' : '−'} {focus.shift}
              {!isEnc ? ' + 26' : ''}) mod 26 =
            </span>
            <span className="text-[#7fff9d] font-semibold text-lg">{focus.cipher}</span>
          </div>
          <div className="text-sm text-gray-300">
            Rumus: <span className="text-[#9dfaff] font-semibold">{formula}</span>
          </div>
        </motion.div>
      )}

      {step >= total - 1 && keyValid && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-card p-4 border border-[#00ff41]"
        >
          <div className="viz-label mb-2">Hasil akhir</div>
          <div className="font-mono text-xl break-all tracking-wider">
            <span className="text-gray-200">{text}</span>
            <span className="text-[#9dfaff] mx-2 font-bold">→</span>
            <span className="text-[#7fff9d] font-semibold">
              {cells.map((c) => c.cipher ?? c.char).join('')}
            </span>
          </div>
        </motion.div>
      )}
    </div>
  );
}
