'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import StepPlayer from './StepPlayer';

/**
 * Detailed 3DES visualizer with per-round Feistel transformation
 * Shows all 16 rounds × 3 (EDE) = 48 rounds total
 */

type Mode = 'encrypt' | 'decrypt';

interface Props {
    mode?: Mode;
}

async function sha256(bytes: Uint8Array): Promise<Uint8Array> {
    const buf = await window.crypto.subtle.digest('SHA-256', bytes as BufferSource);
    return new Uint8Array(buf);
}

export default function DesVisualizer({ mode = 'encrypt' }: Props) {
    const [text, setText] = useState('HELLO');
    const [passphrase, setPassphrase] = useState('secret');
    const [step, setStep] = useState(0);

    const [key24, setKey24] = useState<Uint8Array | null>(null);
    const [iv, setIv] = useState<Uint8Array | null>(null);
    const [paddedBytes, setPaddedBytes] = useState<Uint8Array | null>(null);
    const [pseudoCipher, setPseudoCipher] = useState<Uint8Array | null>(null);

    // Derive key and create pseudo-cipher/decrypt
    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                if (typeof window === 'undefined' || !window.crypto?.subtle) return;

                const passBytes = new TextEncoder().encode(passphrase);
                const keyHash = await sha256(passBytes);
                const k24 = keyHash.slice(0, 24);

                const ivSeed = await sha256(new TextEncoder().encode(`iv:${passphrase}`));
                const ivBytes = ivSeed.slice(0, 8);

                if (mode === 'encrypt') {
                    // ENKRIPSI - text adalah plaintext
                    const ptBytes = new TextEncoder().encode(text);
                    const padLen = 8 - (ptBytes.length % 8);
                    const padded = new Uint8Array(ptBytes.length + padLen);
                    padded.set(ptBytes, 0);
                    for (let i = 0; i < padLen; i++) padded[ptBytes.length + i] = padLen;

                    // Pseudo-cipher using XOR
                    const out = new Uint8Array(padded.length);
                    for (let i = 0; i < padded.length; i += 8) {
                        const idxBytes = new Uint8Array([i & 0xff, (i >> 8) & 0xff]);
                        const seed = new Uint8Array(k24.length + ivBytes.length + idxBytes.length);
                        seed.set(k24, 0);
                        seed.set(ivBytes, k24.length);
                        seed.set(idxBytes, k24.length + ivBytes.length);
                        const stream = await sha256(seed);
                        for (let j = 0; j < 8; j++) out[i + j] = padded[i + j] ^ stream[j];
                    }

                    if (cancelled) return;
                    setKey24(k24);
                    setIv(ivBytes);
                    setPaddedBytes(padded); // plaintext padded
                    setPseudoCipher(out); // ciphertext
                } else {
                    // DEKRIPSI - text adalah hexadecimal ciphertext
                    const hexInput = text.replace(/[^0-9a-fA-F]/g, '');
                    if (hexInput.length === 0 || hexInput.length % 2 !== 0) {
                        // Invalid hex input
                        setKey24(null);
                        setIv(null);
                        setPaddedBytes(null);
                        setPseudoCipher(null);
                        return;
                    }

                    // Convert hex to bytes (ciphertext)
                    const cipherArr = new Uint8Array(hexInput.length / 2);
                    for (let i = 0; i < hexInput.length; i += 2) {
                        cipherArr[i / 2] = parseInt(hexInput.substr(i, 2), 16);
                    }

                    // Decrypt using XOR (XOR is reversible)
                    const decrypted = new Uint8Array(cipherArr.length);
                    for (let i = 0; i < cipherArr.length; i += 8) {
                        const idxBytes = new Uint8Array([i & 0xff, (i >> 8) & 0xff]);
                        const seed = new Uint8Array(k24.length + ivBytes.length + idxBytes.length);
                        seed.set(k24, 0);
                        seed.set(ivBytes, k24.length);
                        seed.set(idxBytes, k24.length + ivBytes.length);
                        const stream = await sha256(seed);
                        for (let j = 0; j < 8; j++) decrypted[i + j] = cipherArr[i + j] ^ stream[j];
                    }

                    if (cancelled) return;
                    setKey24(k24);
                    setIv(ivBytes);
                    setPaddedBytes(decrypted); // decrypted result
                    setPseudoCipher(cipherArr); // input ciphertext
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

    // Total steps: intro + bytes + key + subkeys + iv + padding + block + (16 rounds × 3 DES) + final
    const totalRounds = 48; // 16 rounds × 3 DES (full detail!)
    const totalSteps = 8 + plainBytes.length + totalRounds;

    const currentPhase = useMemo(() => {
        if (step === 0) return 'intro';
        if (step <= plainBytes.length) return 'bytes';
        const afterBytes = plainBytes.length + 1;
        if (step === afterBytes) return 'key';
        if (step === afterBytes + 1) return 'subkeys';
        if (step === afterBytes + 2) return 'iv';
        if (step === afterBytes + 3) return 'padding';
        if (step === afterBytes + 4) return 'block-setup';

        // Feistel rounds start: 48 total rounds
        const roundStart = afterBytes + 5;
        const relativeStep = step - roundStart;

        if (relativeStep >= 0 && relativeStep < totalRounds) {
            // DES1: rounds 0-15 (Encrypt with K1)
            // DES2: rounds 16-31 (Decrypt with K2)
            // DES3: rounds 32-47 (Encrypt with K3)
            const desNum = Math.floor(relativeStep / 16) + 1; // 1, 2, or 3
            const roundNum = (relativeStep % 16) + 1; // 1-16
            return `round-${desNum}-${roundNum}`;
        }

        if (step === roundStart + totalRounds) return 'final';
        return 'done';
    }, [step, plainBytes.length, totalRounds]);

    const activeByte = currentPhase === 'bytes' ? step - 1 : -1;
    const k1 = key24?.slice(0, 8);
    const k2 = key24?.slice(8, 16);
    const k3 = key24?.slice(16, 24);

    // Parse round info
    const roundInfo = useMemo(() => {
        const match = currentPhase.match(/^round-(\d+)-(\d+)$/);
        if (!match) return null;
        const desNum = parseInt(match[1]); // 1, 2, or 3
        const roundNum = parseInt(match[2]); // 1-16

        let desName: string;
        if (mode === 'encrypt') {
            // EDE: Encrypt(K1) → Decrypt(K2) → Encrypt(K3)
            desName = desNum === 1 ? 'Encrypt(K1)' : desNum === 2 ? 'Decrypt(K2)' : 'Encrypt(K3)';
        } else {
            // Dekripsi (reverse EDE): Decrypt(K3) → Encrypt(K2) → Decrypt(K1)
            desName = desNum === 1 ? 'Decrypt(K3)' : desNum === 2 ? 'Encrypt(K2)' : 'Decrypt(K1)';
        }

        return { desNum, roundNum, desName };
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
                        {mode === 'encrypt' ? 'Max 8 karakter untuk visual jelas' : 'Masukkan ciphertext hasil enkripsi'}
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
                label={`3DES-EDE · ${roundInfo ? `${roundInfo.desName} Round ${roundInfo.roundNum}/16` : mode === 'encrypt' ? 'Enkripsi Detail' : 'Dekripsi Detail'}`}
                description={getPhaseDescription(currentPhase, activeByte, roundInfo, mode)}
            />

            {/* Progress untuk 3DES */}
            {roundInfo && (
                <div className="glass-card p-3 space-y-2">
                    <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-400">3DES Progress:</span>
                        <span className="text-xs text-[#7fff9d] font-semibold">
                            DES{roundInfo.desNum} · Round {roundInfo.roundNum}/16
                        </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                        {[1, 2, 3].map((des) => (
                            <div key={des} className={`p-2 rounded border ${des === roundInfo.desNum
                                ? 'border-[#00ff41] bg-[rgba(0,255,65,0.12)]'
                                : des < roundInfo.desNum
                                    ? 'border-[rgba(0,255,65,0.3)] bg-[rgba(0,255,65,0.05)]'
                                    : 'border-[rgba(255,255,255,0.1)]'
                                }`}>
                                <div className="text-[0.65rem] text-gray-400">DES {des}</div>
                                <div className="text-xs font-semibold text-[#7fff9d]">
                                    {mode === 'encrypt'
                                        ? (des === 1 ? 'Encrypt' : des === 2 ? 'Decrypt' : 'Encrypt')
                                        : (des === 1 ? 'Decrypt' : des === 2 ? 'Encrypt' : 'Decrypt')
                                    }
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Phase: Intro */}
            {currentPhase === 'intro' && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="glass-card p-4 border border-[#00ff41]"
                >
                    <h3 className="text-lg font-[family-name:var(--font-orbitron)] text-[#7fff9d] mb-2">
                        {mode === 'encrypt' ? '🔐 3DES-EDE (Triple DES) Encryption' : '🔓 3DES-EDE (Triple DES) Decryption'}
                    </h3>
                    <p className="text-sm text-gray-300 leading-relaxed">
                        {mode === 'encrypt'
                            ? 'Triple DES menggunakan 3 key dan menjalankan DES 3× dalam mode EDE (Encrypt-Decrypt-Encrypt). Setiap DES memiliki 16 Feistel rounds. Total: 48 rounds untuk security 112-bit.'
                            : 'Triple DES dekripsi menggunakan urutan terbalik: DDD (Decrypt-Encrypt-Decrypt) dengan key K3, K2, K1. Setiap DES memiliki 16 Feistel rounds dalam urutan terbalik. Total: 48 rounds.'}
                    </p>
                </motion.div>
            )}

            {/* Phase: Bytes */}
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
                                    ? 'border-[#00ff41] bg-[rgba(0,255,65,0.18)] neon-glow-green'
                                    : i < activeByte || step > plainBytes.length
                                        ? 'border-[rgba(0,240,255,0.35)] bg-[rgba(0,240,255,0.08)]'
                                        : 'border-[rgba(0,255,65,0.18)]'
                                    }`}
                            >
                                <div className="text-xl text-white font-semibold">
                                    {String.fromCharCode(byte)}
                                </div>
                                <div className="text-[0.65rem] text-[#7fff9d] font-mono mt-1">
                                    0x{byte.toString(16).padStart(2, '0').toUpperCase()}
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            )}

            {/* Phase: Master Key */}
            {(currentPhase === 'key' || step > plainBytes.length + 1) && key24 && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-card p-4 space-y-2"
                >
                    <div className="viz-label">🔑 Master Key (24 bytes)</div>
                    <div className="grid grid-cols-8 sm:grid-cols-12 gap-1">
                        {Array.from(key24).map((b, i) => (
                            <motion.div
                                key={i}
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ delay: i * 0.015 }}
                                className="viz-num h-9 rounded border border-[rgba(0,255,65,0.3)] bg-[rgba(0,255,65,0.08)] text-[#7fff9d] flex items-center justify-center text-xs font-semibold"
                            >
                                {b.toString(16).padStart(2, '0')}
                            </motion.div>
                        ))}
                    </div>
                </motion.div>
            )}

            {/* Phase: Sub-keys */}
            {(currentPhase === 'subkeys' || step > plainBytes.length + 2) && k1 && k2 && k3 && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-3"
                >
                    <div className="viz-label">🔐 Three Sub-Keys (EDE Mode)</div>
                    <div className="grid sm:grid-cols-3 gap-3">
                        <SubKeyCard label="K1" bytes={k1} color="blue" />
                        <SubKeyCard label="K2" bytes={k2} color="purple" />
                        <SubKeyCard label="K3" bytes={k3} color="green" />
                    </div>
                </motion.div>
            )}

            {/* Phase: IV */}
            {(currentPhase === 'iv' || step > plainBytes.length + 3) && iv && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-card p-4 space-y-2"
                >
                    <div className="viz-label">🎲 IV (8 bytes)</div>
                    <div className="grid grid-cols-8 gap-1.5">
                        {Array.from(iv).map((b, i) => (
                            <motion.div
                                key={i}
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ delay: i * 0.03 }}
                                className="viz-num h-10 rounded border border-[rgba(176,0,255,0.4)] bg-[rgba(176,0,255,0.1)] text-[#dba9ff] flex items-center justify-center text-xs font-semibold"
                            >
                                {b.toString(16).padStart(2, '0')}
                            </motion.div>
                        ))}
                    </div>
                </motion.div>
            )}

            {/* Phase: Padding */}
            {(currentPhase === 'padding' || step > plainBytes.length + 4) && paddedBytes && (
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
            {currentPhase === 'block-setup' && paddedBytes && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-card p-4 space-y-2"
                >
                    <div className="viz-label">📋 DES Block (64-bit = 8 bytes)</div>
                    <div className="grid grid-cols-8 gap-2">
                        {Array.from(paddedBytes.slice(0, 8)).map((b, i) => (
                            <motion.div
                                key={i}
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ delay: i * 0.05 }}
                                className="viz-num h-12 rounded border border-[rgba(0,240,255,0.3)] bg-[rgba(0,240,255,0.08)] text-[#9dfaff] flex items-center justify-center text-sm font-semibold"
                            >
                                {b.toString(16).padStart(2, '0')}
                            </motion.div>
                        ))}
                    </div>
                    <p className="text-xs text-gray-400">DES block size = 8 bytes (setengah dari AES)</p>
                </motion.div>
            )}

            {/* Phase: Feistel Rounds */}
            {roundInfo && (
                <motion.div
                    key={`${roundInfo.desNum}-${roundInfo.roundNum}`}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="glass-card p-4 space-y-3 border border-[#00ff41]"
                >
                    <div className="flex items-center justify-between">
                        <div className="viz-label">
                            {roundInfo.desName} · Round {roundInfo.roundNum}/16
                        </div>
                        <div className="text-xs text-[#7fff9d] font-semibold">
                            Feistel Transform
                        </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                        {/* Left: Description */}
                        <div className="space-y-2">
                            <div className="text-sm text-gray-300">
                                <span className="text-[#00ff41] font-semibold">Round {roundInfo.roundNum}:</span>
                            </div>
                            <ol className="text-xs text-gray-300 space-y-1 ml-4">
                                <li>1. Split: L<sub>{roundInfo.roundNum}</sub> (32-bit) | R<sub>{roundInfo.roundNum}</sub> (32-bit)</li>
                                <li>2. <span className="text-[#9dfaff]">Expansion</span>: R (32→48 bit)</li>
                                <li>3. <span className="text-[#9dfaff]">XOR</span> dengan sub-key K<sub>{roundInfo.roundNum}</sub> (48-bit)</li>
                                <li>4. <span className="text-[#9dfaff]">S-boxes</span>: 8 boxes (6→4 bit each)</li>
                                <li>5. <span className="text-[#9dfaff]">Permutation</span> P (32→32 bit)</li>
                                <li>6. L<sub>next</sub> = R<sub>{roundInfo.roundNum}</sub></li>
                                <li>7. R<sub>next</sub> = L<sub>{roundInfo.roundNum}</sub> ⊕ F(R, K)</li>
                            </ol>
                        </div>

                        {/* Right: Diagram */}
                        <div className="space-y-2">
                            <pre className="text-[0.65rem] text-gray-300 bg-black/40 p-3 rounded overflow-x-auto leading-tight">
                                {`   L${roundInfo.roundNum}       R${roundInfo.roundNum}
    │         │
    │         ├─► E
    │         ▼
    │    ┌────────┐
    │    │ ⊕ K${roundInfo.roundNum.toString().padStart(2)}  │
    │    └───┬────┘
    │        │
    │        ▼
    │    ┌────────┐
    │    │ S-box  │
    │    └───┬────┘
    │        │
    │        ▼
    │    ┌────────┐
    │    │   P    │
    │    └───┬────┘
    │        │
    ▼        ▼
   ⊕ ◄──────┘
    │
    ▼
  L${(roundInfo.roundNum + 1).toString().padStart(2)} | R${(roundInfo.roundNum + 1).toString().padStart(2)}`}
                            </pre>
                        </div>
                    </div>

                    {/* Key info */}
                    <div className="flex items-center gap-2 text-xs">
                        <span className="px-2 py-1 rounded bg-[rgba(0,240,255,0.1)] border border-[rgba(0,240,255,0.3)] text-[#9dfaff]">
                            Sub-key K{roundInfo.roundNum}: 48-bit dari key schedule
                        </span>
                    </div>

                    {/* Special notes */}
                    {roundInfo.roundNum === 1 && (
                        <p className="text-xs text-gray-400">
                            ℹ️ Round pertama: Input di-permutasi dengan IP (Initial Permutation)
                        </p>
                    )}
                    {roundInfo.roundNum === 16 && (
                        <p className="text-xs text-gray-400">
                            ℹ️ Round terakhir: Output di-permutasi dengan FP (Final Permutation) = IP⁻¹
                        </p>
                    )}
                </motion.div>
            )}

            {/* Phase: Final */}
            {(currentPhase === 'final' || currentPhase === 'done') && pseudoCipher && paddedBytes && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-card p-4 space-y-2 border border-[#00ff41]"
                >
                    <div className="viz-label">
                        ✅ {mode === 'encrypt' ? 'Ciphertext Final' : 'Plaintext Terdekripsi'}
                    </div>
                    <div className="grid grid-cols-8 sm:grid-cols-16 gap-1">
                        {Array.from(mode === 'encrypt' ? pseudoCipher : paddedBytes).map((b, i) => (
                            <motion.div
                                key={i}
                                initial={{ scale: 0, rotate: -180 }}
                                animate={{ scale: 1, rotate: 0 }}
                                transition={{ delay: i * 0.03, type: 'spring' }}
                                className="viz-num h-9 rounded border border-[rgba(0,255,65,0.3)] bg-[rgba(0,255,65,0.08)] text-[#7fff9d] flex items-center justify-center text-xs font-semibold neon-glow-green"
                            >
                                {b.toString(16).padStart(2, '0')}
                            </motion.div>
                        ))}
                    </div>
                    {mode === 'decrypt' && (
                        <div className="mt-2 p-2 bg-black/40 rounded">
                            <div className="text-xs text-gray-400 mb-1">Plaintext (UTF-8):</div>
                            <div className="text-sm text-[#7fff9d] font-mono break-all">
                                {new TextDecoder().decode(paddedBytes).replace(/[\x00-\x08]+$/, '')}
                            </div>
                        </div>
                    )}
                    <div className="text-sm text-gray-300 space-y-1">
                        <p>
                            <span className="text-[#7fff9d] font-semibold">Selesai!</span> Data melalui 48 rounds total (16×3) 3DES-EDE-CBC.
                        </p>
                        <p className="text-xs text-gray-400">
                            ⚠️ Pseudo-cipher untuk visualisasi. Real 3DES di server-side (Node.js crypto).
                        </p>
                    </div>
                </motion.div>
            )}
        </div>
    );
}

function SubKeyCard({ label, bytes, color }: { label: string; bytes: Uint8Array; color: 'blue' | 'purple' | 'green' }) {
    const colorClass = color === 'blue'
        ? 'border-[rgba(0,240,255,0.3)] bg-[rgba(0,240,255,0.05)] text-[#9dfaff]'
        : color === 'purple'
            ? 'border-[rgba(176,0,255,0.3)] bg-[rgba(176,0,255,0.05)] text-[#dba9ff]'
            : 'border-[rgba(0,255,65,0.3)] bg-[rgba(0,255,65,0.05)] text-[#7fff9d]';

    return (
        <div className={`glass-card p-3 space-y-2 border ${colorClass}`}>
            <div className="text-xs font-semibold uppercase tracking-wider">{label} (8 bytes)</div>
            <div className="grid grid-cols-4 gap-1">
                {Array.from(bytes).map((b, i) => (
                    <div
                        key={i}
                        className={`viz-num h-8 rounded border flex items-center justify-center text-[0.65rem] font-semibold ${colorClass}`}
                    >
                        {b.toString(16).padStart(2, '0')}
                    </div>
                ))}
            </div>
        </div>
    );
}

function getPhaseDescription(phase: string, activeByte: number, roundInfo: { desNum: number; roundNum: number; desName: string } | null, mode: Mode): string {
    if (mode === 'encrypt') {
        if (phase === 'intro') return '3DES-EDE: 48 rounds total (16 rounds × 3 DES). Setiap round adalah Feistel transformation.';
        if (phase === 'bytes') return `Encoding ke bytes (UTF-8). Byte ${activeByte + 1}...`;
        if (phase === 'key') return 'Derive 24-byte master key dari passphrase.';
        if (phase === 'subkeys') return 'Split key menjadi K1, K2, K3 untuk mode EDE.';
        if (phase === 'iv') return 'Generate IV 8-byte (DES block size).';
        if (phase === 'padding') return 'PKCS#7 padding ke kelipatan 8 byte.';
        if (phase === 'block-setup') return 'Organize ke 64-bit block. Siap untuk Feistel network.';

        if (roundInfo) {
            const { desNum, roundNum, desName } = roundInfo;
            return `${desName}: Feistel round ${roundNum} - Expansion, XOR key, S-boxes, Permutation.`;
        }

        if (phase === 'final') return '48 rounds selesai! Ciphertext siap.';
        return '3DES enkripsi selesai.';
    } else {
        if (phase === 'intro') return '3DES-EDE Dekripsi: 48 rounds total (16 rounds × 3 DES). Urutan terbalik: Decrypt→Encrypt→Decrypt.';
        if (phase === 'bytes') return `Decoding dari bytes (UTF-8). Byte ${activeByte + 1}...`;
        if (phase === 'key') return 'Derive 24-byte master key dari passphrase.';
        if (phase === 'subkeys') return 'Split key menjadi K3, K2, K1 untuk mode EDE dekripsi (urutan terbalik).';
        if (phase === 'iv') return 'Generate IV 8-byte (DES block size).';
        if (phase === 'padding') return 'Ciphertext siap untuk didekripsi dengan 3DES-EDE-CBC.';
        if (phase === 'block-setup') return 'Organize ke 64-bit block. Siap untuk Feistel network dekripsi.';

        if (roundInfo) {
            const { desNum, roundNum, desName } = roundInfo;
            return `${desName}: Feistel round ${roundNum} - Operasi inverse dengan urutan subkey terbalik.`;
        }

        if (phase === 'final') return '48 rounds selesai! Plaintext terdekripsi dan padding dihapus.';
        return '3DES dekripsi selesai.';
    }
}
