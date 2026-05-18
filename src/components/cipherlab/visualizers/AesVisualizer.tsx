'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import StepPlayer from './StepPlayer';

/**
 * AES-256-CBC visualizer.
 * Encrypt: passphrase → SHA-256 (32B key) → random IV (16B) → CBC encrypt → "iv:cipher" base64.
 * Decrypt: parse "iv:cipher" → split → derive key → CBC decrypt → strip PKCS#7 padding → plaintext.
 *
 * Mirrors the pipeline of [`src/lib/crypto/aes.ts`](src/lib/crypto/aes.ts).
 */

type Mode = 'encrypt' | 'decrypt';

const ENCRYPT_STEPS = [
  {
    title: 'Input',
    text: 'User memberi plaintext + passphrase. Plaintext akan dibagi blok 16-byte oleh AES nanti.',
  },
  {
    title: 'Derive Key',
    text: 'Passphrase dilewatkan SHA-256 → 32 byte (256-bit) tepat untuk AES-256.',
  },
  {
    title: 'Generate IV',
    text: '16 byte acak dari CSPRNG. IV per-enkripsi membuat plaintext sama → cipher berbeda.',
  },
  {
    title: 'Pad + CBC',
    text: 'Plaintext di-PKCS#7-pad ke kelipatan 16B. Tiap blok di-XOR dengan blok cipher sebelumnya (blok 1 dengan IV) lalu di-encrypt AES.',
  },
  {
    title: 'Format Output',
    text: 'IV dan ciphertext digabung dengan separator ":" dalam Base64 agar mudah disimpan/dikirim.',
  },
];

const DECRYPT_STEPS = [
  {
    title: 'Parse Input',
    text: 'Pisahkan string "iv_b64:cipher_b64" pada karakter ":" pertama. Decode tiap bagian dari Base64.',
  },
  {
    title: 'Derive Key',
    text: 'Passphrase dilewatkan SHA-256 → 32 byte. Harus sama persis dengan key saat encrypt.',
  },
  {
    title: 'CBC Decrypt',
    text: 'Tiap blok cipher di-decrypt AES, lalu di-XOR dengan blok cipher sebelumnya (atau IV untuk blok 1).',
  },
  {
    title: 'Strip Padding',
    text: 'Byte terakhir = jumlah padding PKCS#7 yang harus dibuang dari hasil terakhir.',
  },
  {
    title: 'Plaintext',
    text: 'Sisa byte di-decode UTF-8 untuk memulihkan pesan asli.',
  },
];

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(' ');
}

function bytesToBase64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return typeof btoa === 'function' ? btoa(s) : '';
}

function base64ToBytes(b64: string): Uint8Array {
  if (typeof atob !== 'function') return new Uint8Array();
  try {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return new Uint8Array();
  }
}

interface Props {
  mode?: Mode;
}

export default function AesVisualizer({ mode = 'encrypt' }: Props) {
  if (mode === 'decrypt') return <AesDecryptView />;
  return <AesEncryptView />;
}

/* ───────────────────────── ENCRYPT VIEW ───────────────────────── */

function AesEncryptView() {
  const [text, setText] = useState('hello world from cipherlab');
  const [passphrase, setPassphrase] = useState('mySecret123');
  const [step, setStep] = useState(0);

  const [derivedKey, setDerivedKey] = useState<Uint8Array | null>(null);
  const [iv, setIv] = useState<Uint8Array | null>(null);
  const [cipher, setCipher] = useState<Uint8Array | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (typeof window === 'undefined' || !window.crypto?.subtle) return;
        if (!cancelled) setError('');
        const passBytes = new TextEncoder().encode(passphrase);
        const keyBuf = await window.crypto.subtle.digest('SHA-256', passBytes);
        const keyBytes = new Uint8Array(keyBuf);
        const ivBytes = window.crypto.getRandomValues(new Uint8Array(16));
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
        setDerivedKey(keyBytes);
        setIv(ivBytes);
        setCipher(new Uint8Array(ctBuf));
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [text, passphrase]);

  const total = ENCRYPT_STEPS.length;

  const plainBytes = useMemo(() => new TextEncoder().encode(text), [text]);
  const plainBlocks: Uint8Array[] = useMemo(() => {
    const blocks: Uint8Array[] = [];
    for (let i = 0; i < plainBytes.length; i += 16) blocks.push(plainBytes.slice(i, i + 16));
    return blocks;
  }, [plainBytes]);
  const cipherBlocks: Uint8Array[] = useMemo(() => {
    if (!cipher) return [];
    const blocks: Uint8Array[] = [];
    for (let i = 0; i < cipher.length; i += 16) blocks.push(cipher.slice(i, i + 16));
    return blocks;
  }, [cipher]);

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">Plaintext</label>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">Passphrase</label>
          <input
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
        </div>
      </div>

      <StepPlayer
        step={step}
        total={total}
        onChange={setStep}
        speedMs={1500}
        label={`AES-256-CBC · Enkripsi · ${ENCRYPT_STEPS[step].title}`}
        description={ENCRYPT_STEPS[step].text}
      />

      {error && (
        <div className="glass-card p-3 border border-[#ff6b35] text-sm text-[#ff6b35] font-mono">
          {error}
        </div>
      )}

      <div className="grid sm:grid-cols-5 gap-2">
        {ENCRYPT_STEPS.map((s, i) => (
          <motion.div
            key={i}
            animate={{
              scale: i === step ? 1.03 : 1,
              opacity: i === step ? 1 : i < step ? 0.85 : 0.55,
            }}
            className={`glass-card p-3 text-xs ${
              i === step ? 'border border-[#00f0ff] neon-glow-blue' : ''
            }`}
          >
            <div className="font-[family-name:var(--font-orbitron)] text-[#00f0ff] uppercase tracking-widest mb-1">
              {i + 1}. {s.title}
            </div>
            <div className="text-gray-400 leading-snug">{s.text}</div>
          </motion.div>
        ))}
      </div>

      {step === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid sm:grid-cols-2 gap-3">
          <div className="glass-card p-3">
            <div className="text-xs text-gray-400 uppercase tracking-widest mb-1">Plaintext (UTF-8)</div>
            <div className="font-mono text-xs break-all text-[#00f0ff]">{plainBytes.length} byte</div>
            <div className="font-mono text-[0.7rem] text-gray-500 break-all mt-1">
              {bytesToHex(plainBytes)}
            </div>
          </div>
          <div className="glass-card p-3">
            <div className="text-xs text-gray-400 uppercase tracking-widest mb-1">Passphrase</div>
            <div className="font-mono text-sm text-[#b000ff]">{passphrase || '(kosong)'}</div>
          </div>
        </motion.div>
      )}

      {step === 1 && derivedKey && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4 space-y-2">
          <div className="viz-label">SHA-256(passphrase) → 32 byte key</div>
          <ByteGrid bytes={derivedKey} tone="green" />
        </motion.div>
      )}

      {step === 2 && iv && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4 space-y-2">
          <div className="viz-label">Random IV (16 byte)</div>
          <ByteGrid bytes={iv} tone="purple" />
          <p className="text-sm text-gray-300">
            IV unik per-enkripsi → ciphertext berbeda walau plaintext sama. IV aman dipublikasikan.
          </p>
        </motion.div>
      )}

      {step === 3 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
          <div className="viz-label">Pad + CBC chaining</div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="glass-card p-3 space-y-2">
              <div className="text-sm text-gray-300 font-semibold">Plaintext blok (16B masing-masing)</div>
              {plainBlocks.map((blk, i) => (
                <BlockRow key={i} label={`P${i + 1}`} bytes={blk} tone="blue" />
              ))}
            </div>
            <div className="glass-card p-3 space-y-2">
              <div className="text-sm text-gray-300 font-semibold">Ciphertext blok (output AES)</div>
              {cipherBlocks.map((blk, i) => (
                <BlockRow key={i} label={`C${i + 1}`} bytes={blk} tone="green" />
              ))}
            </div>
          </div>
          <p className="text-sm text-gray-300 leading-relaxed">
            CBC: <span className="text-[#9dfaff] font-semibold">C₁ = AES_K(P₁ ⊕ IV)</span>,{' '}
            <span className="text-[#9dfaff] font-semibold">C_i = AES_K(P_i ⊕ C_{'i-1'})</span>. Padding PKCS#7
            menambah blok ekstra bila plaintext sudah kelipatan 16.
          </p>
        </motion.div>
      )}

      {step === 4 && iv && cipher && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4 space-y-2">
          <div className="viz-label">Final output</div>
          <div className="font-mono text-sm break-all leading-relaxed tracking-wide">
            <span className="text-[#dba9ff] font-semibold">{bytesToBase64(iv)}</span>
            <span className="text-gray-300 mx-1.5 font-bold">:</span>
            <span className="text-[#7fff9d] font-semibold">{bytesToBase64(cipher)}</span>
          </div>
          <p className="text-sm text-gray-300">
            Format <code className="text-[#9dfaff] font-semibold px-1">{`{iv_b64}:{cipher_b64}`}</code> persis seperti
            modul <code className="text-[#9dfaff] font-semibold px-1">aes.ts</code>.
          </p>
        </motion.div>
      )}
    </div>
  );
}

/* ───────────────────────── DECRYPT VIEW ───────────────────────── */

function AesDecryptView() {
  // Default sample: pre-fill encrypted form so user can hit play immediately
  const [combined, setCombined] = useState('');
  const [passphrase, setPassphrase] = useState('mySecret123');
  const [seedText] = useState('hello world from cipherlab');
  const [step, setStep] = useState(0);

  const [derivedKey, setDerivedKey] = useState<Uint8Array | null>(null);
  const [iv, setIv] = useState<Uint8Array | null>(null);
  const [cipher, setCipher] = useState<Uint8Array | null>(null);
  const [paddedPlain, setPaddedPlain] = useState<Uint8Array | null>(null);
  const [plainText, setPlainText] = useState<string>('');
  const [error, setError] = useState('');

  // Generate a fresh sample ciphertext on mount so the user has something valid to play with.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (typeof window === 'undefined' || !window.crypto?.subtle) return;
        const passBytes = new TextEncoder().encode('mySecret123');
        const keyBuf = await window.crypto.subtle.digest('SHA-256', passBytes);
        const keyBytes = new Uint8Array(keyBuf);
        const ivBytes = window.crypto.getRandomValues(new Uint8Array(16));
        const cryptoKey = await window.crypto.subtle.importKey(
          'raw',
          keyBytes,
          { name: 'AES-CBC' },
          false,
          ['encrypt']
        );
        const ctBuf = await window.crypto.subtle.encrypt(
          { name: 'AES-CBC', iv: ivBytes },
          cryptoKey,
          new TextEncoder().encode(seedText)
        );
        if (cancelled) return;
        const ivB64 = bytesToBase64(ivBytes);
        const ctB64 = bytesToBase64(new Uint8Array(ctBuf));
        setCombined(`${ivB64}:${ctB64}`);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [seedText]);

  // Parse + decrypt whenever inputs change
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (typeof window === 'undefined' || !window.crypto?.subtle) return;
        if (!cancelled) setError('');
        if (!combined || !combined.includes(':')) {
          setIv(null);
          setCipher(null);
          setPaddedPlain(null);
          setPlainText('');
          return;
        }
        const idx = combined.indexOf(':');
        const ivB64 = combined.slice(0, idx);
        const ctB64 = combined.slice(idx + 1);
        const ivBytes = base64ToBytes(ivB64);
        const ctBytes = base64ToBytes(ctB64);

        const passBytes = new TextEncoder().encode(passphrase);
        const keyBuf = await window.crypto.subtle.digest('SHA-256', passBytes);
        const keyBytes = new Uint8Array(keyBuf);

        if (cancelled) return;
        setDerivedKey(keyBytes);
        setIv(ivBytes);
        setCipher(ctBytes);

        if (ivBytes.length !== 16 || ctBytes.length === 0 || ctBytes.length % 16 !== 0) {
          setPaddedPlain(null);
          setPlainText('');
          setError('Format tidak valid: IV harus 16 byte, ciphertext kelipatan 16.');
          return;
        }

        const cryptoKey = await window.crypto.subtle.importKey(
          'raw',
          keyBytes,
          { name: 'AES-CBC' },
          false,
          ['decrypt']
        );
        // Decrypt without auto-strip: use raw decrypt with disabled padding by manually
        // re-padding-checking. WebCrypto AES-CBC always strips PKCS#7 on decrypt and
        // throws if padding is invalid. We catch that to surface a friendly error.
        try {
          const ptBuf = await window.crypto.subtle.decrypt(
            { name: 'AES-CBC', iv: ivBytes as BufferSource },
            cryptoKey,
            ctBytes as BufferSource
          );
          if (cancelled) return;
          const ptBytes = new Uint8Array(ptBuf);
          // Reconstruct the padded version for visualization (last block padding length).
          const padLen =
            ctBytes.length - ptBytes.length > 0 ? ctBytes.length - ptBytes.length : 0;
          const padded = new Uint8Array(ptBytes.length + padLen);
          padded.set(ptBytes, 0);
          for (let i = 0; i < padLen; i++) padded[ptBytes.length + i] = padLen;
          setPaddedPlain(padded);
          setPlainText(new TextDecoder().decode(ptBytes));
        } catch (e) {
          setPaddedPlain(null);
          setPlainText('');
          setError(
            e instanceof Error
              ? `Dekripsi gagal: ${e.message}. Passphrase atau ciphertext salah.`
              : 'Dekripsi gagal.'
          );
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [combined, passphrase]);

  const total = DECRYPT_STEPS.length;

  const cipherBlocks: Uint8Array[] = useMemo(() => {
    if (!cipher) return [];
    const blocks: Uint8Array[] = [];
    for (let i = 0; i < cipher.length; i += 16) blocks.push(cipher.slice(i, i + 16));
    return blocks;
  }, [cipher]);

  const paddedPlainBlocks: Uint8Array[] = useMemo(() => {
    if (!paddedPlain) return [];
    const blocks: Uint8Array[] = [];
    for (let i = 0; i < paddedPlain.length; i += 16) blocks.push(paddedPlain.slice(i, i + 16));
    return blocks;
  }, [paddedPlain]);

  const padLen = useMemo(() => {
    if (!paddedPlain || paddedPlain.length === 0) return 0;
    return paddedPlain[paddedPlain.length - 1];
  }, [paddedPlain]);

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">
            Ciphertext (format <code className="text-[#9dfaff]">iv_b64:cipher_b64</code>)
          </label>
          <input
            value={combined}
            onChange={(e) => setCombined(e.target.value)}
            className="cyber-input w-full px-3 py-2 text-xs font-mono"
            placeholder="iv_b64:cipher_b64"
          />
          <p className="text-[0.65rem] text-gray-500">
            Default contoh dibuat otomatis dari plaintext &quot;{seedText}&quot;.
          </p>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">Passphrase</label>
          <input
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
          <p className="text-[0.65rem] text-gray-500">
            Harus identik dengan yang dipakai saat enkripsi.
          </p>
        </div>
      </div>

      <StepPlayer
        step={step}
        total={total}
        onChange={setStep}
        speedMs={1500}
        label={`AES-256-CBC · Dekripsi · ${DECRYPT_STEPS[step].title}`}
        description={DECRYPT_STEPS[step].text}
      />

      {error && (
        <div className="glass-card p-3 border border-[#ff6b35] text-sm text-[#ff6b35] font-mono break-all">
          {error}
        </div>
      )}

      {/* Pipeline */}
      <div className="grid sm:grid-cols-5 gap-2">
        {DECRYPT_STEPS.map((s, i) => (
          <motion.div
            key={i}
            animate={{
              scale: i === step ? 1.03 : 1,
              opacity: i === step ? 1 : i < step ? 0.85 : 0.55,
            }}
            className={`glass-card p-3 text-xs ${
              i === step ? 'border border-[#00ff41] neon-glow-green' : ''
            }`}
          >
            <div className="font-[family-name:var(--font-orbitron)] text-[#7fff9d] uppercase tracking-widest mb-1">
              {i + 1}. {s.title}
            </div>
            <div className="text-gray-400 leading-snug">{s.text}</div>
          </motion.div>
        ))}
      </div>

      {/* Step 0: parse input */}
      {step === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
          <div className="glass-card p-3 space-y-2">
            <div className="viz-label">Split string pada karakter ":" pertama</div>
            <div className="font-mono text-xs break-all">
              {combined ? (
                <>
                  <span className="text-[#dba9ff] font-semibold">{combined.split(':')[0]}</span>
                  <span className="text-gray-300 mx-1 font-bold">:</span>
                  <span className="text-[#7fff9d] font-semibold">
                    {combined.slice(combined.indexOf(':') + 1)}
                  </span>
                </>
              ) : (
                <span className="text-gray-500">(input kosong)</span>
              )}
            </div>
          </div>
          {iv && cipher && (
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="glass-card p-3 space-y-2">
                <div className="viz-label">IV (16 byte)</div>
                <ByteGrid bytes={iv} tone="purple" />
              </div>
              <div className="glass-card p-3 space-y-2">
                <div className="viz-label">Ciphertext ({cipher.length} byte)</div>
                <div className="font-mono text-[0.7rem] break-all text-[#7fff9d]">
                  {bytesToHex(cipher)}
                </div>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Step 1: derive key */}
      {step === 1 && derivedKey && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4 space-y-2">
          <div className="viz-label">SHA-256(passphrase) → 32 byte key</div>
          <ByteGrid bytes={derivedKey} tone="green" />
          <p className="text-sm text-gray-300">
            Sama persis seperti saat encrypt. Kalau passphrase salah, key salah → output sampah.
          </p>
        </motion.div>
      )}

      {/* Step 2: CBC decrypt blocks */}
      {step === 2 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
          <div className="viz-label">CBC decrypt per blok</div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="glass-card p-3 space-y-2">
              <div className="text-sm text-gray-300 font-semibold">Ciphertext blok</div>
              {cipherBlocks.length > 0 ? (
                cipherBlocks.map((blk, i) => (
                  <BlockRow key={i} label={`C${i + 1}`} bytes={blk} tone="green" />
                ))
              ) : (
                <div className="text-gray-500 font-mono text-xs">(belum tersedia)</div>
              )}
            </div>
            <div className="glass-card p-3 space-y-2">
              <div className="text-sm text-gray-300 font-semibold">Plaintext blok (masih padded)</div>
              {paddedPlainBlocks.length > 0 ? (
                paddedPlainBlocks.map((blk, i) => (
                  <BlockRow key={i} label={`P${i + 1}`} bytes={blk} tone="blue" />
                ))
              ) : (
                <div className="text-gray-500 font-mono text-xs">(menunggu dekripsi)</div>
              )}
            </div>
          </div>
          <p className="text-sm text-gray-300 leading-relaxed">
            CBC decrypt: <span className="text-[#9dfaff] font-semibold">P₁ = AES⁻¹_K(C₁) ⊕ IV</span>,{' '}
            <span className="text-[#9dfaff] font-semibold">P_i = AES⁻¹_K(C_i) ⊕ C_{'i-1'}</span>. Tiap blok bergantung
            pada blok cipher sebelumnya.
          </p>
        </motion.div>
      )}

      {/* Step 3: strip padding */}
      {step === 3 && paddedPlain && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4 space-y-3">
          <div className="viz-label">Strip PKCS#7 padding</div>
          <div className="font-mono text-sm">
            <span className="text-gray-300">Byte terakhir = </span>
            <span className="text-[#dba9ff] font-bold text-lg">{padLen}</span>
            <span className="text-gray-300"> → buang {padLen} byte terakhir.</span>
          </div>
          <PaddingView padded={paddedPlain} padLen={padLen} />
        </motion.div>
      )}

      {/* Step 4: final plaintext */}
      {step === 4 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4 space-y-2 border border-[#00ff41]">
          <div className="viz-label">Plaintext akhir (UTF-8)</div>
          <div className="font-mono text-lg break-all text-[#7fff9d] tracking-wide">
            {plainText || <span className="text-gray-500">—</span>}
          </div>
          {plainText && (
            <div className="font-mono text-[0.7rem] text-gray-500 break-all">
              {bytesToHex(new TextEncoder().encode(plainText))}
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}

/* ───────────────────────── helpers ───────────────────────── */

function ByteGrid({ bytes, tone }: { bytes: Uint8Array; tone: 'green' | 'purple' | 'blue' }) {
  const cls =
    tone === 'green'
      ? 'border-[rgba(0,255,65,0.3)] bg-[rgba(0,255,65,0.08)] text-[#7fff9d]'
      : tone === 'purple'
      ? 'border-[rgba(176,0,255,0.4)] bg-[rgba(176,0,255,0.1)] text-[#dba9ff]'
      : 'border-[rgba(0,240,255,0.4)] bg-[rgba(0,240,255,0.08)] text-[#9dfaff]';
  return (
    <div className="grid grid-cols-8 sm:grid-cols-16 gap-1.5">
      {Array.from(bytes).map((b, i) => (
        <div
          key={i}
          className={`viz-num h-10 rounded border flex items-center justify-center text-sm font-semibold ${cls}`}
        >
          {b.toString(16).padStart(2, '0')}
        </div>
      ))}
    </div>
  );
}

function BlockRow({
  label,
  bytes,
  tone,
}: {
  label: string;
  bytes: Uint8Array;
  tone: 'blue' | 'green';
}) {
  const cls =
    tone === 'blue'
      ? 'border-[rgba(0,240,255,0.25)] bg-[rgba(0,240,255,0.05)] text-[#9dfaff]'
      : 'border-[rgba(0,255,65,0.25)] bg-[rgba(0,255,65,0.05)] text-[#7fff9d]';
  return (
    <div className={`font-mono text-sm break-all rounded p-2.5 border tracking-wide ${cls}`}>
      <span className="text-gray-300 font-semibold">{label}:</span> {bytesToHex(bytes)}
    </div>
  );
}

function PaddingView({ padded, padLen }: { padded: Uint8Array; padLen: number }) {
  const totalLen = padded.length;
  const dataEnd = totalLen - padLen;
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-8 sm:grid-cols-16 gap-1.5">
        {Array.from(padded).map((b, i) => {
          const isPad = i >= dataEnd;
          return (
            <div
              key={i}
              className={`viz-num h-10 rounded border flex items-center justify-center text-sm font-semibold ${
                isPad
                  ? 'border-[#ff6b35] bg-[rgba(255,107,53,0.15)] text-[#ffb38a]'
                  : 'border-[rgba(0,240,255,0.25)] bg-[rgba(0,240,255,0.05)] text-[#9dfaff]'
              }`}
            >
              {b.toString(16).padStart(2, '0')}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-gray-300">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block w-2 h-2 rounded-sm bg-[#9dfaff]" /> data ({dataEnd} byte)
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block w-2 h-2 rounded-sm bg-[#ffb38a]" /> padding ({padLen} byte)
        </span>
      </div>
    </div>
  );
}
