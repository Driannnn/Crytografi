'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import StepPlayer from './StepPlayer';

/**
 * Detailed AES-256-CBC visualizer with per-round transformation
 * Shows all 14 rounds of AES encryption step-by-step
 */

type Mode = 'encrypt' | 'decrypt';

interface Props {
  mode?: Mode;
}

// AES S-box for SubBytes visualization (simplified, first row only for demo)
const SBOX_SAMPLE = [0x63, 0x7c, 0x77, 0x7b, 0xf2, 0x6b, 0x6f, 0xc5, 0x30, 0x01, 0x67, 0x2b, 0xfe, 0xd7, 0xab, 0x76];

export default function AesVisualizer({ mode = 'encrypt' }: Props) {
  const [text, setText] = useState('HELLO');
  const [passphrase, setPassphrase] = useState('secret');
  const [step, setStep] = useState(0);

  const [derivedKey, setDerivedKey] = useState<Uint8Array | null>(null);
  const [iv, setIv] = useState<Uint8Array | null>(null);
  const [paddedBytes, setPaddedBytes] = useState<Uint8Array | null>(null);
  const [cipherBytes, setCipherBytes] = useState<Uint8Array | null>(null);
  const [stateBlocks, setStateBlocks] = useState<Uint8Array[]>([]);

  // Derive key and perform encryption/decryption
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (typeof window === 'undefined' || !window.crypto?.subtle) return;

        const passBytes = new TextEncoder().encode(passphrase);
        const keyBuf = await window.crypto.subtle.digest('SHA-256', passBytes);
        const keyBytes = new Uint8Array(keyBuf);

        // Deterministic IV for demo
        const ivSeed = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(`iv:${passphrase}`));
        const ivBytes = new Uint8Array(ivSeed).slice(0, 16);

        if (mode === 'encrypt') {
          // ENKRIPSI
          const cryptoKey = await window.crypto.subtle.importKey(
            'raw',
            keyBytes,
            { name: 'AES-CBC' },
            false,
            ['encrypt']
          );

          const ptBytes = new TextEncoder().encode(text);
          const ctBuf = await window.crypto.subtle.encrypt(
            { name: 'AES-CBC', iv: ivBytes },
            cryptoKey,
            ptBytes
          );

          if (cancelled) return;

          const cipherArr = new Uint8Array(ctBuf);
          const padLen = 16 - (ptBytes.length % 16);
          const padded = new Uint8Array(ptBytes.length + padLen);
          padded.set(ptBytes);
          for (let i = 0; i < padLen; i++) {
            padded[ptBytes.length + i] = padLen;
          }

          // Generate pseudo state blocks for visualization
          const blocks: Uint8Array[] = [];
          for (let i = 0; i < padded.length; i += 16) {
            blocks.push(padded.slice(i, i + 16));
          }

          setDerivedKey(keyBytes);
          setIv(ivBytes);
          setPaddedBytes(padded);
          setCipherBytes(cipherArr);
          setStateBlocks(blocks);
        } else {
          // DEKRIPSI
          // Parse hexadecimal input
          const hexInput = text.replace(/[^0-9a-fA-F]/g, ''); // Remove non-hex chars
          if (hexInput.length === 0 || hexInput.length % 2 !== 0) {
            // Invalid hex input, reset states
            setDerivedKey(null);
            setIv(null);
            setPaddedBytes(null);
            setCipherBytes(null);
            setStateBlocks([]);
            return;
          }

          // Convert hex string to bytes
          const cipherArr = new Uint8Array(hexInput.length / 2);
          for (let i = 0; i < hexInput.length; i += 2) {
            cipherArr[i / 2] = parseInt(hexInput.substr(i, 2), 16);
          }

          // Decrypt the ciphertext
          const decKey = await window.crypto.subtle.importKey(
            'raw',
            keyBytes,
            { name: 'AES-CBC' },
            false,
            ['decrypt']
          );

          const decBuf = await window.crypto.subtle.decrypt(
            { name: 'AES-CBC', iv: ivBytes },
            decKey,
            cipherArr
          );

          if (cancelled) return;

          const decrypted = new Uint8Array(decBuf);

          // Generate blocks from ciphertext for visualization
          const blocks: Uint8Array[] = [];
          for (let i = 0; i < cipherArr.length; i += 16) {
            blocks.push(cipherArr.slice(i, i + 16));
          }

          setDerivedKey(keyBytes);
          setIv(ivBytes);
          setPaddedBytes(decrypted); // decrypted result
          setCipherBytes(cipherArr); // input ciphertext
          setStateBlocks(blocks);
        }
      } catch (e) {
        console.error(e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [text, passphrase, mode]);

  const plainBytes = useMemo(() => new TextEncoder().encode(text), [text]);

  // Calculate total steps: intro + bytes + key + iv + padding + 14 rounds + final
  // Each round has 4 substeps (SubBytes, ShiftRows, MixColumns, AddRoundKey)
  const totalSteps = 6 + plainBytes.length + (14 * 4) + 1; // ~70+ steps for short text

  const currentPhase = useMemo(() => {
    if (step === 0) return 'intro';
    if (step <= plainBytes.length) return 'bytes';
    const afterBytes = plainBytes.length + 1;
    if (step === afterBytes) return 'key';
    if (step === afterBytes + 1) return 'iv';
    if (step === afterBytes + 2) return 'padding';
    if (step === afterBytes + 3) return 'block-setup';

    // Round steps: afterBytes + 4 onwards
    const roundStart = afterBytes + 4;
    const relativeStep = step - roundStart;

    if (relativeStep >= 0 && relativeStep < 56) { // 14 rounds × 4 substeps
      const roundNum = Math.floor(relativeStep / 4) + 1;
      const subStep = relativeStep % 4;
      return `round-${roundNum}-${subStep}`;
    }

    if (step === roundStart + 56) return 'final';
    return 'done';
  }, [step, plainBytes.length]);

  const activeByte = currentPhase === 'bytes' ? step - 1 : -1;

  // Parse round info from phase
  const roundInfo = useMemo(() => {
    const match = currentPhase.match(/^round-(\d+)-(\d+)$/);
    if (!match) return null;
    const roundNum = parseInt(match[1]);
    const subStep = parseInt(match[2]);

    if (mode === 'encrypt') {
      const subSteps = ['SubBytes', 'ShiftRows', 'MixColumns', 'AddRoundKey'];
      // Skip MixColumns in last round
      if (roundNum === 14 && subStep === 2) return { roundNum, subStep: 3, name: subSteps[3] };
      return { roundNum, subStep, name: subSteps[subStep] };
    } else {
      // Dekripsi: urutan terbalik dengan operasi inverse
      const subSteps = ['InvShiftRows', 'InvSubBytes', 'InvAddRoundKey', 'InvMixColumns'];
      // Skip InvMixColumns di round pertama (yang sebenarnya round terakhir enkripsi)
      if (roundNum === 1 && subStep === 3) return { roundNum, subStep: 2, name: subSteps[2] };
      return { roundNum, subStep, name: subSteps[subStep] };
    }
  }, [currentPhase, mode]);

  return (
    <div className="space-y-6">
      {/* Inputs */}
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">
            {mode === 'encrypt' ? 'Plaintext' : 'Ciphertext (hex)'}
          </label>
          <input
            value={text}
            maxLength={mode === 'encrypt' ? 8 : undefined}
            onChange={(e) => {
              setText(e.target.value);
              setStep(0);
            }}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
            placeholder={mode === 'encrypt' ? 'Max 8 chars' : 'Enter ciphertext'}
          />
          <p className="text-[0.65rem] text-gray-500">
            {mode === 'encrypt' ? 'Max 8 karakter untuk visual yang jelas' : 'Masukkan ciphertext hasil enkripsi'}
          </p>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">Passphrase</label>
          <input
            value={passphrase}
            onChange={(e) => {
              setPassphrase(e.target.value);
              setStep(0);
            }}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
        </div>
      </div>

      {/* Step Player */}
      <StepPlayer
        step={step}
        total={totalSteps}
        onChange={setStep}
        speedMs={600}
        label={`AES-256-CBC · ${roundInfo ? `Round ${roundInfo.roundNum}/${14} · ${roundInfo.name}` : mode === 'encrypt' ? 'Enkripsi Detail' : 'Dekripsi Detail'}`}
        description={getPhaseDescription(currentPhase, activeByte, roundInfo, mode)}
      />

      {/* Progress Bar untuk Rounds */}
      {roundInfo && (
        <div className="glass-card p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-400">Progress Rounds:</span>
            <span className="text-xs text-[#00f0ff] font-semibold">{roundInfo.roundNum}/14</span>
          </div>
          <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-[#00f0ff] to-[#00ff41]"
              initial={{ width: 0 }}
              animate={{ width: `${(roundInfo.roundNum / 14) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
      )}

      {/* Phase: Intro */}
      {currentPhase === 'intro' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-card p-4 border border-[#00f0ff]"
        >
          <h3 className="text-lg font-[family-name:var(--font-orbitron)] text-[#00f0ff] mb-2">
            {mode === 'encrypt' ? '🔐 AES-256-CBC Encryption (Detailed)' : '🔓 AES-256-CBC Decryption (Detailed)'}
          </h3>
          <p className="text-sm text-gray-300 leading-relaxed">
            {mode === 'encrypt'
              ? 'Advanced Encryption Standard dengan key 256-bit dan 14 transformation rounds. Visualisasi ini menampilkan setiap round secara detail: SubBytes, ShiftRows, MixColumns, dan AddRoundKey.'
              : 'Advanced Encryption Standard dengan key 256-bit dan 14 transformation rounds (terbalik). Visualisasi ini menampilkan setiap round dekripsi secara detail: InvShiftRows, InvSubBytes, InvAddRoundKey, dan InvMixColumns.'}
          </p>
        </motion.div>
      )}

      {/* Phase: Byte-by-byte plaintext */}
      {(currentPhase === 'bytes' || step > plainBytes.length) && (
        <div className="space-y-3">
          <div className="viz-label">Plaintext Bytes (UTF-8)</div>
          <div className="flex flex-wrap gap-2">
            {Array.from(plainBytes).map((byte, i) => (
              <motion.div
                key={i}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{
                  scale: i === activeByte ? 1.15 : 1,
                  opacity: i <= activeByte || step > plainBytes.length ? 1 : 0.4,
                }}
                className={`viz-cell w-16 h-16 rounded-lg border flex flex-col items-center justify-center ${i === activeByte
                  ? 'border-[#00f0ff] bg-[rgba(0,240,255,0.18)] neon-glow-blue'
                  : i < activeByte || step > plainBytes.length
                    ? 'border-[rgba(0,255,65,0.35)] bg-[rgba(0,255,65,0.08)]'
                    : 'border-[rgba(0,240,255,0.18)]'
                  }`}
              >
                <div className="text-xl text-white font-semibold">
                  {String.fromCharCode(byte)}
                </div>
                <div className="text-[0.65rem] text-[#9dfaff] font-mono mt-1">
                  0x{byte.toString(16).padStart(2, '0').toUpperCase()}
                </div>
              </motion.div>
            ))}
          </div>
          {activeByte >= 0 && (
            <motion.div
              key={activeByte}
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-sm text-gray-300"
            >
              '{String.fromCharCode(plainBytes[activeByte])}' = {plainBytes[activeByte]} = 0x{plainBytes[activeByte].toString(16).padStart(2, '0').toUpperCase()}
            </motion.div>
          )}
        </div>
      )}

      {/* Phase: Derived Key */}
      {(currentPhase === 'key' || step > plainBytes.length + 1) && derivedKey && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4 space-y-2"
        >
          <div className="viz-label">🔑 AES-256 Key (32 bytes)</div>
          <div className="grid grid-cols-8 sm:grid-cols-16 gap-1">
            {Array.from(derivedKey).map((b, i) => (
              <motion.div
                key={i}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: i * 0.01 }}
                className="viz-num h-9 rounded border border-[rgba(0,255,65,0.3)] bg-[rgba(0,255,65,0.08)] text-[#7fff9d] flex items-center justify-center text-xs font-semibold"
              >
                {b.toString(16).padStart(2, '0')}
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Phase: IV */}
      {(currentPhase === 'iv' || step > plainBytes.length + 2) && iv && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4 space-y-2"
        >
          <div className="viz-label">🎲 IV (16 bytes)</div>
          <div className="grid grid-cols-8 sm:grid-cols-16 gap-1">
            {Array.from(iv).map((b, i) => (
              <motion.div
                key={i}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: i * 0.01 }}
                className="viz-num h-9 rounded border border-[rgba(176,0,255,0.4)] bg-[rgba(176,0,255,0.1)] text-[#dba9ff] flex items-center justify-center text-xs font-semibold"
              >
                {b.toString(16).padStart(2, '0')}
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Phase: Padding */}
      {(currentPhase === 'padding' || step > plainBytes.length + 3) && paddedBytes && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4 space-y-2"
        >
          <div className="viz-label">📦 PKCS#7 Padding</div>
          <div className="grid grid-cols-8 sm:grid-cols-16 gap-1">
            {Array.from(paddedBytes).map((b, i) => {
              const isPadding = i >= plainBytes.length;
              return (
                <motion.div
                  key={i}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: i * 0.02 }}
                  className={`viz-num h-9 rounded border flex items-center justify-center text-xs font-semibold ${isPadding
                    ? 'border-[#ff6b35] bg-[rgba(255,107,53,0.15)] text-[#ffb38a]'
                    : 'border-[rgba(0,240,255,0.25)] bg-[rgba(0,240,255,0.05)] text-[#9dfaff]'
                    }`}
                >
                  {b.toString(16).padStart(2, '0')}
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Phase: Block Setup */}
      {(currentPhase === 'block-setup' || roundInfo || currentPhase === 'final' || currentPhase === 'done') && stateBlocks.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4 space-y-2"
        >
          <div className="viz-label">📋 State Block (4×4 matrix, 16 bytes)</div>
          {stateBlocks.map((block, blockIdx) => (
            <div key={blockIdx} className="space-y-2">
              <div className="text-xs text-gray-400">Block {blockIdx + 1}:</div>
              <div className="grid grid-cols-4 gap-2">
                {Array.from(block).map((b, i) => (
                  <motion.div
                    key={i}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className="viz-num h-12 rounded border border-[rgba(0,240,255,0.3)] bg-[rgba(0,240,255,0.08)] text-[#9dfaff] flex items-center justify-center text-sm font-semibold"
                  >
                    {b.toString(16).padStart(2, '0')}
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </motion.div>
      )}

      {/* Phase: AES Rounds */}
      {roundInfo && (
        <motion.div
          key={`round-${roundInfo.roundNum}-${roundInfo.subStep}`}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-card p-4 space-y-3 border border-[#00f0ff]"
        >
          <div className="flex items-center justify-between">
            <div className="viz-label">Round {roundInfo.roundNum} · Step {roundInfo.subStep + 1}/4</div>
            <div className="text-xs text-[#00f0ff] font-semibold">{roundInfo.name}</div>
          </div>

          {mode === 'encrypt' ? (
            <>
              {/* ENKRIPSI: SubBytes */}
              {roundInfo.subStep === 0 && (
                <div className="space-y-2">
                  <p className="text-sm text-gray-300">
                    <span className="text-[#00f0ff] font-semibold">SubBytes:</span> Setiap byte di-substitusi menggunakan S-box (non-linear transformation)
                  </p>
                  <div className="grid grid-cols-8 gap-1">
                    {SBOX_SAMPLE.map((val, i) => (
                      <div key={i} className="viz-num h-8 rounded border border-[rgba(0,255,65,0.25)] bg-[rgba(0,255,65,0.05)] text-[#7fff9d] flex items-center justify-center text-[0.7rem] font-semibold">
                        {val.toString(16).padStart(2, '0')}
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-400">S-box sample (row 0). Provides confusion property.</p>
                </div>
              )}

              {/* ENKRIPSI: ShiftRows */}
              {roundInfo.subStep === 1 && (
                <div className="space-y-2">
                  <p className="text-sm text-gray-300">
                    <span className="text-[#00f0ff] font-semibold">ShiftRows:</span> Circular shift setiap row (row 0: 0, row 1: 1, row 2: 2, row 3: 3 byte)
                  </p>
                  <pre className="text-[0.7rem] text-gray-300 bg-black/30 p-3 rounded">
                    {`[a0 a1 a2 a3]    [a0 a1 a2 a3]
[b0 b1 b2 b3] => [b1 b2 b3 b0]
[c0 c1 c2 c3]    [c2 c3 c0 c1]
[d0 d1 d2 d3]    [d3 d0 d1 d2]`}
                  </pre>
                  <p className="text-xs text-gray-400">Provides diffusion across columns.</p>
                </div>
              )}

              {/* ENKRIPSI: MixColumns */}
              {roundInfo.subStep === 2 && roundInfo.roundNum < 14 && (
                <div className="space-y-2">
                  <p className="text-sm text-gray-300">
                    <span className="text-[#00f0ff] font-semibold">MixColumns:</span> Matrix multiplication di GF(2⁸) untuk setiap kolom
                  </p>
                  <pre className="text-[0.7rem] text-gray-300 bg-black/30 p-3 rounded">
                    {`[02 03 01 01]   [s0]   [s0']
[01 02 03 01] × [s1] = [s1']
[01 01 02 03]   [s2]   [s2']
[03 01 01 02]   [s3]   [s3']`}
                  </pre>
                  <p className="text-xs text-gray-400">Galois Field multiplication. Skip di round terakhir.</p>
                </div>
              )}

              {/* ENKRIPSI: AddRoundKey */}
              {roundInfo.subStep === 3 && (
                <div className="space-y-2">
                  <p className="text-sm text-gray-300">
                    <span className="text-[#00f0ff] font-semibold">AddRoundKey:</span> XOR state dengan round key dari key schedule
                  </p>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-[#9dfaff]">State</span>
                    <span className="text-gray-400">⊕</span>
                    <span className="text-[#7fff9d]">RoundKey[{roundInfo.roundNum}]</span>
                    <span className="text-gray-400">=</span>
                    <span className="text-[#dba9ff]">New State</span>
                  </div>
                  <p className="text-xs text-gray-400">Round key derived dari main key dengan key expansion.</p>
                </div>
              )}
            </>
          ) : (
            <>
              {/* DEKRIPSI: InvShiftRows */}
              {roundInfo.subStep === 0 && (
                <div className="space-y-2">
                  <p className="text-sm text-gray-300">
                    <span className="text-[#00f0ff] font-semibold">InvShiftRows:</span> Reverse circular shift (row 0: 0, row 1: -1, row 2: -2, row 3: -3 byte)
                  </p>
                  <pre className="text-[0.7rem] text-gray-300 bg-black/30 p-3 rounded">
                    {`[a0 a1 a2 a3]    [a0 a1 a2 a3]
[b1 b2 b3 b0] => [b0 b1 b2 b3]
[c2 c3 c0 c1]    [c0 c1 c2 c3]
[d3 d0 d1 d2]    [d0 d1 d2 d3]`}
                  </pre>
                  <p className="text-xs text-gray-400">Kebalikan dari ShiftRows untuk dekripsi.</p>
                </div>
              )}

              {/* DEKRIPSI: InvSubBytes */}
              {roundInfo.subStep === 1 && (
                <div className="space-y-2">
                  <p className="text-sm text-gray-300">
                    <span className="text-[#00f0ff] font-semibold">InvSubBytes:</span> Substitusi balik menggunakan Inverse S-box
                  </p>
                  <div className="grid grid-cols-8 gap-1">
                    {SBOX_SAMPLE.map((val, i) => (
                      <div key={i} className="viz-num h-8 rounded border border-[rgba(255,107,53,0.3)] bg-[rgba(255,107,53,0.08)] text-[#ffb38a] flex items-center justify-center text-[0.7rem] font-semibold">
                        {val.toString(16).padStart(2, '0')}
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-400">Inverse S-box untuk membalik substitusi enkripsi.</p>
                </div>
              )}

              {/* DEKRIPSI: InvAddRoundKey */}
              {roundInfo.subStep === 2 && (
                <div className="space-y-2">
                  <p className="text-sm text-gray-300">
                    <span className="text-[#00f0ff] font-semibold">InvAddRoundKey:</span> XOR state dengan round key (identik dengan AddRoundKey)
                  </p>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-[#9dfaff]">State</span>
                    <span className="text-gray-400">⊕</span>
                    <span className="text-[#7fff9d]">RoundKey[{15 - roundInfo.roundNum}]</span>
                    <span className="text-gray-400">=</span>
                    <span className="text-[#dba9ff]">New State</span>
                  </div>
                  <p className="text-xs text-gray-400">Key schedule digunakan dalam urutan terbalik untuk dekripsi.</p>
                </div>
              )}

              {/* DEKRIPSI: InvMixColumns */}
              {roundInfo.subStep === 3 && roundInfo.roundNum > 1 && (
                <div className="space-y-2">
                  <p className="text-sm text-gray-300">
                    <span className="text-[#00f0ff] font-semibold">InvMixColumns:</span> Inverse matrix multiplication di GF(2⁸)
                  </p>
                  <pre className="text-[0.7rem] text-gray-300 bg-black/30 p-3 rounded">
                    {`[0E 0B 0D 09]   [s0]   [s0']
[09 0E 0B 0D] × [s1] = [s1']
[0D 09 0E 0B]   [s2]   [s2']
[0B 0D 09 0E]   [s3]   [s3']`}
                  </pre>
                  <p className="text-xs text-gray-400">Inverse matrix untuk membalik MixColumns. Skip di round pertama.</p>
                </div>
              )}
            </>
          )}
        </motion.div>
      )}

      {/* Phase: Final Result */}
      {(currentPhase === 'final' || currentPhase === 'done') && (mode === 'encrypt' ? cipherBytes : paddedBytes) && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4 space-y-2 border border-[#00ff41]"
        >
          <div className="viz-label">{mode === 'encrypt' ? '✅ Ciphertext Final' : '✅ Plaintext Terdekripsi'}</div>
          <div className="grid grid-cols-8 sm:grid-cols-16 gap-1">
            {Array.from(mode === 'encrypt' ? cipherBytes! : paddedBytes!).map((b, i) => (
              <motion.div
                key={i}
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: i * 0.02, type: 'spring' }}
                className="viz-num h-9 rounded border border-[rgba(0,255,65,0.3)] bg-[rgba(0,255,65,0.08)] text-[#7fff9d] flex items-center justify-center text-xs font-semibold neon-glow-green"
              >
                {b.toString(16).padStart(2, '0')}
              </motion.div>
            ))}
          </div>
          {mode === 'decrypt' && paddedBytes && (
            <div className="mt-2 p-2 bg-black/40 rounded">
              <div className="text-xs text-gray-400 mb-1">Plaintext (UTF-8):</div>
              <div className="text-sm text-[#7fff9d] font-mono break-all">
                {new TextDecoder().decode(paddedBytes)}
              </div>
            </div>
          )}
          <p className="text-sm text-gray-300 mt-2">
            <span className="text-[#7fff9d] font-semibold">Selesai!</span> {mode === 'encrypt' ? 'Data terenkripsi melalui 14 rounds AES-256-CBC.' : 'Data terdekripsi melalui 14 rounds AES-256-CBC (reverse order).'}
          </p>
        </motion.div>
      )}
    </div>
  );
}

function getPhaseDescription(phase: string, activeByte: number, roundInfo: { roundNum: number; subStep: number; name: string } | null, mode: Mode): string {
  if (phase === 'intro') {
    return mode === 'encrypt'
      ? 'AES-256 dengan 14 rounds transformation. Setiap round terdiri dari 4 operasi kriptografi.'
      : 'AES-256 dekripsi dengan 14 rounds dalam urutan terbalik. Menggunakan inverse operations.';
  }
  if (phase === 'bytes') return `Encoding karakter ke bytes (UTF-8). Byte ${activeByte + 1}...`;
  if (phase === 'key') return 'Derive 256-bit key dari passphrase menggunakan SHA-256.';
  if (phase === 'iv') return 'Generate random IV 16-byte untuk CBC mode.';
  if (phase === 'padding') {
    return mode === 'encrypt'
      ? 'PKCS#7 padding ke kelipatan 16 byte (AES block size).'
      : 'Ciphertext akan didekripsi dan padding akan dihapus di akhir.';
  }
  if (phase === 'block-setup') {
    return mode === 'encrypt'
      ? 'Organize bytes ke 4×4 state matrix. Siap untuk transformasi AES.'
      : 'Organize ciphertext ke 4×4 state matrix. Siap untuk dekripsi AES.';
  }

  if (roundInfo) {
    const { roundNum, name } = roundInfo;
    // ENKRIPSI
    if (name === 'SubBytes') return `Round ${roundNum}: Substitusi byte dengan S-box untuk confusion.`;
    if (name === 'ShiftRows') return `Round ${roundNum}: Shift circular tiap row untuk diffusion.`;
    if (name === 'MixColumns') return roundNum === 14
      ? `Round ${roundNum}: Skip MixColumns di round terakhir.`
      : `Round ${roundNum}: Mix kolom dengan Galois Field multiplication.`;
    if (name === 'AddRoundKey') return `Round ${roundNum}: XOR dengan round key untuk security.`;

    // DEKRIPSI
    if (name === 'InvShiftRows') return `Round ${roundNum}: Reverse shift circular tiap row (dekripsi).`;
    if (name === 'InvSubBytes') return `Round ${roundNum}: Inverse S-box substitution untuk kembalikan byte.`;
    if (name === 'InvAddRoundKey') return `Round ${roundNum}: XOR dengan round key (inverse, sama seperti AddRoundKey).`;
    if (name === 'InvMixColumns') return roundNum === 1
      ? `Round ${roundNum}: Skip InvMixColumns di round pertama dekripsi.`
      : `Round ${roundNum}: Inverse matrix multiplication untuk kembalikan kolom.`;
  }

  if (phase === 'final') {
    return mode === 'encrypt'
      ? 'Transformasi selesai! Ciphertext siap.'
      : 'Dekripsi selesai! Plaintext berhasil dikembalikan.';
  }
  return mode === 'encrypt' ? 'Enkripsi AES-256 selesai.' : 'Dekripsi AES-256 selesai.';
}
