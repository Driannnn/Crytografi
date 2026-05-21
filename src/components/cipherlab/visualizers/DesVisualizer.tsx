'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import StepPlayer from './StepPlayer';

/**
 * DES (Triple-DES / 3DES-EDE) visualizer.
 *
 * The implementation in [`src/lib/crypto/des.ts`](src/lib/crypto/des.ts) uses 3DES-EDE-CBC
 * via Node.js. Browsers do not expose DES through WebCrypto, so this visualizer focuses
 * on the structural pipeline:
 *
 *   passphrase → SHA-256 (24B = K1|K2|K3) → IV (8B) → PKCS#7 pad
 *     → IP → 16 Feistel rounds (E-expansion, S-box, P-permutation)
 *     → FP → CBC chaining → "iv_b64:cipher_b64"
 *
 * Byte grids and round states are derived deterministically from the input via SHA-256
 * so users see a consistent illustration of the pipeline shape, not real DES output.
 * That distinction is called out clearly in the UI footer.
 */

type Mode = 'encrypt' | 'decrypt';

const ENCRYPT_STEPS = [
  {
    title: 'Input',
    text: 'Plaintext + passphrase. DES bekerja per blok 8 byte (64-bit), jadi plaintext akan dibagi blok dengan PKCS#7 padding.',
  },
  {
    title: 'Derive Key (24B)',
    text: '3DES butuh 24 byte key (3 × 8B sub-key). Ambil dari SHA-256(passphrase) lalu potong 24 byte pertama → K1, K2, K3.',
  },
  {
    title: 'Generate IV (8B)',
    text: 'IV 8 byte acak per enkripsi. Membuat plaintext sama menghasilkan ciphertext berbeda. Aman dipublikasikan.',
  },
  {
    title: '16 Feistel Rounds',
    text: 'Per blok: IP → split L|R 32-bit → 16 round F = P(S(E(R) ⊕ K_i)) → swap → FP. 3DES menjalankan ini 3× (E-D-E) dengan K1, K2, K3.',
  },
  {
    title: 'CBC + Output',
    text: 'Tiap blok 8B di-XOR dengan blok cipher sebelumnya (atau IV utk blok 1) sebelum 3DES. Output: "iv_b64:cipher_b64".',
  },
];

const DECRYPT_STEPS = [
  {
    title: 'Parse Input',
    text: 'Pisahkan "iv_b64:cipher_b64" pada ":" pertama. Decode keduanya dari Base64 → IV (8B) + ciphertext (kelipatan 8).',
  },
  {
    title: 'Derive Key (24B)',
    text: 'SHA-256(passphrase) → ambil 24 byte pertama untuk merekonstruksi K1, K2, K3 yang sama.',
  },
  {
    title: 'Reverse 3DES Per Blok',
    text: '3DES decrypt = D_K1(E_K2(D_K3(C))). Round Feistel dijalankan dengan urutan sub-key dibalik.',
  },
  {
    title: 'CBC Un-chain',
    text: 'P_i = D(C_i) ⊕ C_{i-1}. Untuk blok pertama, XOR dengan IV. Tiap blok bergantung pada cipher sebelumnya.',
  },
  {
    title: 'Strip Padding',
    text: 'Byte terakhir = jumlah padding PKCS#7. Buang lalu decode UTF-8 untuk plaintext akhir.',
  },
];

/** SHA-256 → Uint8Array. Dipakai utk derive key 24B & illustrative pseudo-data. */
async function sha256(bytes: Uint8Array): Promise<Uint8Array> {
  const buf = await window.crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return new Uint8Array(buf);
}

function bytesToHex(bytes: Uint8Array, sep = ' '): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(sep);
}

function bytesToBase64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return typeof btoa === 'function' ? btoa(s) : '';
}

interface Props {
  mode?: Mode;
}

export default function DesVisualizer({ mode = 'encrypt' }: Props) {
  if (mode === 'decrypt') return <DesDecryptView />;
  return <DesEncryptView />;
}

/* ───────────────────────── ENCRYPT VIEW ───────────────────────── */

function DesEncryptView() {
  const [text, setText] = useState('hello cipherlab');
  const [passphrase, setPassphrase] = useState('mySecret123');
  const [step, setStep] = useState(0);

  const [key24, setKey24] = useState<Uint8Array | null>(null);
  const [iv, setIv] = useState<Uint8Array | null>(null);
  const [pseudoCipher, setPseudoCipher] = useState<Uint8Array | null>(null);

  // Derive 24B key (real) and illustrative ciphertext (pseudo via SHA-256 chaining).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (typeof window === 'undefined' || !window.crypto?.subtle) return;
        const passBytes = new TextEncoder().encode(passphrase);
        const keyHash = await sha256(passBytes);
        const k24 = keyHash.slice(0, 24);

        // Stable IV derived from passphrase (so the demo is deterministic per input).
        const ivSeed = await sha256(new TextEncoder().encode(`iv:${passphrase}`));
        const ivBytes = ivSeed.slice(0, 8);

        // Illustrative ciphertext: pad text to 8B blocks, XOR each with hashed
        // (key||iv||index) so the byte grid looks plausibly random and reacts
        // to inputs. NOT real DES output.
        const ptBytes = new TextEncoder().encode(text);
        const padLen = 8 - (ptBytes.length % 8);
        const padded = new Uint8Array(ptBytes.length + padLen);
        padded.set(ptBytes, 0);
        for (let i = 0; i < padLen; i++) padded[ptBytes.length + i] = padLen;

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
        setPseudoCipher(out);
      } catch {
        /* ignore */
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
    const padLen = 8 - (plainBytes.length % 8);
    const padded = new Uint8Array(plainBytes.length + padLen);
    padded.set(plainBytes, 0);
    for (let i = 0; i < padLen; i++) padded[plainBytes.length + i] = padLen;
    for (let i = 0; i < padded.length; i += 8) blocks.push(padded.slice(i, i + 8));
    return blocks;
  }, [plainBytes]);

  const cipherBlocks: Uint8Array[] = useMemo(() => {
    if (!pseudoCipher) return [];
    const blocks: Uint8Array[] = [];
    for (let i = 0; i < pseudoCipher.length; i += 8) blocks.push(pseudoCipher.slice(i, i + 8));
    return blocks;
  }, [pseudoCipher]);

  const k1 = key24?.slice(0, 8);
  const k2 = key24?.slice(8, 16);
  const k3 = key24?.slice(16, 24);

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
        label={`3DES-EDE-CBC · Enkripsi · ${ENCRYPT_STEPS[step].title}`}
        description={ENCRYPT_STEPS[step].text}
      />

      <div className="grid sm:grid-cols-5 gap-2">
        {ENCRYPT_STEPS.map((s, i) => (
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

      {/* Step 0: input */}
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
            <div className="text-[0.65rem] text-gray-500 mt-1">
              Akan dilewatkan SHA-256 untuk turunkan key.
            </div>
          </div>
        </motion.div>
      )}

      {/* Step 1: derive key 24B (K1|K2|K3) */}
      {step === 1 && key24 && k1 && k2 && k3 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
          <div className="glass-card p-4 space-y-2">
            <div className="viz-label">SHA-256(passphrase)[0:24] → K1 | K2 | K3</div>
            <ByteGrid bytes={key24} tone="green" />
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <SubKeyCard label="K1" bytes={k1} tone="blue" />
            <SubKeyCard label="K2" bytes={k2} tone="purple" />
            <SubKeyCard label="K3" bytes={k3} tone="green" />
          </div>
          <p className="text-sm text-gray-300">
            3DES-EDE: <span className="text-[#9dfaff] font-semibold">C = E_K3(D_K2(E_K1(P)))</span>.
            Tiga DES berturut-turut dengan tiga sub-key 8 byte.
          </p>
        </motion.div>
      )}

      {/* Step 2: IV */}
      {step === 2 && iv && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4 space-y-2">
          <div className="viz-label">IV (8 byte) — block size DES = 8</div>
          <ByteGrid bytes={iv} tone="purple" />
          <p className="text-sm text-gray-300">
            DES blok 8 byte (vs 16 byte di AES) → IV juga 8 byte. Implementasi nyata pakai{' '}
            <code className="text-[#9dfaff] font-semibold px-1">randomBytes(8)</code>.
          </p>
        </motion.div>
      )}

      {/* Step 3: 16 Feistel rounds illustration */}
      {step === 3 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
          <div className="glass-card p-4 space-y-3">
            <div className="viz-label">Struktur 1 round Feistel DES (per 64-bit block)</div>
            <FeistelDiagram />
            <p className="text-sm text-gray-300 leading-relaxed">
              Tiap round memakai sub-key 48-bit dari key schedule. Fungsi{' '}
              <span className="text-[#9dfaff] font-semibold">F</span> = expansion 32→48 →
              XOR sub-key → 8 S-box (6→4) → permutasi P. 16 round identik di tiap pemanggilan DES;
              3DES menjalankannya tiga kali.
            </p>
          </div>
          <RoundProgress />
        </motion.div>
      )}

      {/* Step 4: CBC + final output */}
      {step === 4 && iv && pseudoCipher && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="glass-card p-3 space-y-2">
              <div className="text-sm text-gray-300 font-semibold">Plaintext blok (8B + PKCS#7)</div>
              {plainBlocks.map((blk, i) => (
                <BlockRow key={i} label={`P${i + 1}`} bytes={blk} tone="blue" />
              ))}
            </div>
            <div className="glass-card p-3 space-y-2">
              <div className="text-sm text-gray-300 font-semibold">Ciphertext blok (ilustrasi)</div>
              {cipherBlocks.map((blk, i) => (
                <BlockRow key={i} label={`C${i + 1}`} bytes={blk} tone="green" />
              ))}
            </div>
          </div>
          <div className="glass-card p-4 space-y-2 border border-[#00ff41]">
            <div className="viz-label">Final output (format iv_b64:cipher_b64)</div>
            <div className="font-mono text-sm break-all leading-relaxed tracking-wide">
              <span className="text-[#dba9ff] font-semibold">{bytesToBase64(iv)}</span>
              <span className="text-gray-300 mx-1.5 font-bold">:</span>
              <span className="text-[#7fff9d] font-semibold">{bytesToBase64(pseudoCipher)}</span>
            </div>
            <p className="text-sm text-gray-300 leading-relaxed">
              CBC: <span className="text-[#9dfaff] font-semibold">C₁ = 3DES_K(P₁ ⊕ IV)</span>,{' '}
              <span className="text-[#9dfaff] font-semibold">C_i = 3DES_K(P_i ⊕ C_{'i-1'})</span>.
              Format string identik dengan <code className="text-[#9dfaff] font-semibold px-1">aes.ts</code>.
            </p>
          </div>
        </motion.div>
      )}

      <p className="text-[0.7rem] text-gray-500 leading-snug">
        Catatan: Browser tidak menyediakan DES via WebCrypto. Implementasi nyata di project ini
        ([`des.ts`](src/lib/crypto/des.ts:1)) memakai <code className="text-[#9dfaff] px-1">des-ede3-cbc</code>{' '}
        dari modul Node.js <code className="text-[#9dfaff] px-1">crypto</code>. Byte grid pada visualizer
        ini didasarkan pada SHA-256 keying (deterministik per input), bukan output DES asli — tujuannya
        untuk menggambarkan bentuk pipeline.
      </p>
    </div>
  );
}

/* ───────────────────────── DECRYPT VIEW ───────────────────────── */

function DesDecryptView() {
  const [combined, setCombined] = useState('');
  const [passphrase, setPassphrase] = useState('mySecret123');
  const [seedText] = useState('hello cipherlab');
  const [step, setStep] = useState(0);

  const [key24, setKey24] = useState<Uint8Array | null>(null);
  const [iv, setIv] = useState<Uint8Array | null>(null);
  const [cipher, setCipher] = useState<Uint8Array | null>(null);
  const [paddedPlain, setPaddedPlain] = useState<Uint8Array | null>(null);
  const [plainText, setPlainText] = useState<string>('');
  const [error, setError] = useState('');

  // Generate sample ciphertext on mount (illustrative, mirrors encrypt view's logic).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (typeof window === 'undefined' || !window.crypto?.subtle) return;
        const keyHash = await sha256(new TextEncoder().encode('mySecret123'));
        const k24 = keyHash.slice(0, 24);
        const ivSeed = await sha256(new TextEncoder().encode(`iv:mySecret123`));
        const ivBytes = ivSeed.slice(0, 8);

        const ptBytes = new TextEncoder().encode(seedText);
        const padLen = 8 - (ptBytes.length % 8);
        const padded = new Uint8Array(ptBytes.length + padLen);
        padded.set(ptBytes, 0);
        for (let i = 0; i < padLen; i++) padded[ptBytes.length + i] = padLen;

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
        setCombined(`${bytesToBase64(ivBytes)}:${bytesToBase64(out)}`);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [seedText]);

  // Parse + reverse-pseudo-decrypt whenever inputs change.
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

        const keyHash = await sha256(new TextEncoder().encode(passphrase));
        const k24 = keyHash.slice(0, 24);

        if (cancelled) return;
        setKey24(k24);
        setIv(ivBytes);
        setCipher(ctBytes);

        if (ivBytes.length !== 8 || ctBytes.length === 0 || ctBytes.length % 8 !== 0) {
          setPaddedPlain(null);
          setPlainText('');
          setError('Format tidak valid: IV harus 8 byte, ciphertext kelipatan 8.');
          return;
        }

        // Mirror the encrypt-side pseudo-stream so this view stays consistent.
        const out = new Uint8Array(ctBytes.length);
        for (let i = 0; i < ctBytes.length; i += 8) {
          const idxBytes = new Uint8Array([i & 0xff, (i >> 8) & 0xff]);
          const seed = new Uint8Array(k24.length + ivBytes.length + idxBytes.length);
          seed.set(k24, 0);
          seed.set(ivBytes, k24.length);
          seed.set(idxBytes, k24.length + ivBytes.length);
          const stream = await sha256(seed);
          for (let j = 0; j < 8; j++) out[i + j] = ctBytes[i + j] ^ stream[j];
        }
        const padLen = out[out.length - 1];
        if (padLen < 1 || padLen > 8) {
          setPaddedPlain(out);
          setPlainText('');
          setError('Padding tidak valid — passphrase atau ciphertext salah.');
          return;
        }
        const ptBytes = out.slice(0, out.length - padLen);
        setPaddedPlain(out);
        try {
          setPlainText(new TextDecoder('utf-8', { fatal: true }).decode(ptBytes));
        } catch {
          setPlainText('');
          setError('Hasil bukan UTF-8 valid — passphrase salah.');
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
    for (let i = 0; i < cipher.length; i += 8) blocks.push(cipher.slice(i, i + 8));
    return blocks;
  }, [cipher]);

  const paddedPlainBlocks: Uint8Array[] = useMemo(() => {
    if (!paddedPlain) return [];
    const blocks: Uint8Array[] = [];
    for (let i = 0; i < paddedPlain.length; i += 8) blocks.push(paddedPlain.slice(i, i + 8));
    return blocks;
  }, [paddedPlain]);

  const padLen = useMemo(() => {
    if (!paddedPlain || paddedPlain.length === 0) return 0;
    const last = paddedPlain[paddedPlain.length - 1];
    return last >= 1 && last <= 8 ? last : 0;
  }, [paddedPlain]);

  const k1 = key24?.slice(0, 8);
  const k2 = key24?.slice(8, 16);
  const k3 = key24?.slice(16, 24);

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
        label={`3DES-EDE-CBC · Dekripsi · ${DECRYPT_STEPS[step].title}`}
        description={DECRYPT_STEPS[step].text}
      />

      {error && (
        <div className="glass-card p-3 border border-[#ff6b35] text-sm text-[#ff6b35] font-mono break-all">
          {error}
        </div>
      )}

      <div className="grid sm:grid-cols-5 gap-2">
        {DECRYPT_STEPS.map((s, i) => (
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
            <div className="font-[family-name:var(--font-orbitron)] text-[#9dfaff] uppercase tracking-widest mb-1">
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
                <div className="viz-label">IV (8 byte)</div>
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
      {step === 1 && key24 && k1 && k2 && k3 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
          <div className="glass-card p-4 space-y-2">
            <div className="viz-label">SHA-256(passphrase)[0:24] → K1 | K2 | K3</div>
            <ByteGrid bytes={key24} tone="green" />
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <SubKeyCard label="K1" bytes={k1} tone="blue" />
            <SubKeyCard label="K2" bytes={k2} tone="purple" />
            <SubKeyCard label="K3" bytes={k3} tone="green" />
          </div>
          <p className="text-sm text-gray-300">
            Sama persis seperti saat encrypt. Jika passphrase salah, K1/K2/K3 salah → output sampah
            atau padding tidak valid.
          </p>
        </motion.div>
      )}

      {/* Step 2: reverse 3DES rounds */}
      {step === 2 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
          <div className="glass-card p-4 space-y-3">
            <div className="viz-label">3DES decrypt = D_K1(E_K2(D_K3(C)))</div>
            <FeistelDiagram />
            <p className="text-sm text-gray-300 leading-relaxed">
              Karena Feistel symmetric, dekripsi tiap DES = jalankan 16 round dengan urutan sub-key{' '}
              <span className="text-[#9dfaff] font-semibold">dibalik</span> (K16…K1). 3DES membalik
              juga urutan tahap E-D-E menjadi D-E-D.
            </p>
          </div>
          <RoundProgress reverse />
        </motion.div>
      )}

      {/* Step 3: CBC un-chain */}
      {step === 3 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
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
            CBC decrypt: <span className="text-[#9dfaff] font-semibold">P₁ = 3DES⁻¹(C₁) ⊕ IV</span>,{' '}
            <span className="text-[#9dfaff] font-semibold">P_i = 3DES⁻¹(C_i) ⊕ C_{'i-1'}</span>.
          </p>
        </motion.div>
      )}

      {/* Step 4: strip padding + plaintext */}
      {step === 4 && paddedPlain && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
          <div className="glass-card p-4 space-y-3">
            <div className="viz-label">Strip PKCS#7 padding</div>
            <div className="font-mono text-sm">
              <span className="text-gray-300">Byte terakhir = </span>
              <span className="text-[#dba9ff] font-bold text-lg">{padLen}</span>
              <span className="text-gray-300"> → buang {padLen} byte terakhir.</span>
            </div>
            <PaddingView padded={paddedPlain} padLen={padLen} />
          </div>
          <div className="glass-card p-4 space-y-2 border border-[#00ff41]">
            <div className="viz-label">Plaintext akhir (UTF-8)</div>
            <div className="font-mono text-lg break-all text-[#7fff9d] tracking-wide">
              {plainText || <span className="text-gray-500">—</span>}
            </div>
          </div>
        </motion.div>
      )}

      <p className="text-[0.7rem] text-gray-500 leading-snug">
        Catatan: visualizer ini menggunakan stream pseudo-DES (SHA-256 keystream) agar bisa berjalan
        di browser. Implementasi nyata di [`des.ts`](src/lib/crypto/des.ts:1) memakai{' '}
        <code className="text-[#9dfaff] px-1">des-ede3-cbc</code> via Node crypto.
      </p>
    </div>
  );
}

/* ───────────────────────── shared helpers ───────────────────────── */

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

function SubKeyCard({
  label,
  bytes,
  tone,
}: {
  label: string;
  bytes: Uint8Array;
  tone: 'blue' | 'purple' | 'green';
}) {
  const color =
    tone === 'blue' ? '#9dfaff' : tone === 'purple' ? '#dba9ff' : '#7fff9d';
  const border =
    tone === 'blue'
      ? 'rgba(0,240,255,0.3)'
      : tone === 'purple'
      ? 'rgba(176,0,255,0.3)'
      : 'rgba(0,255,65,0.3)';
  return (
    <div className="glass-card p-3 space-y-1" style={{ borderColor: border }}>
      <div
        className="text-xs font-[family-name:var(--font-orbitron)] uppercase tracking-widest font-semibold"
        style={{ color }}
      >
        {label} (8 byte)
      </div>
      <div className="font-mono text-xs break-all" style={{ color }}>
        {bytesToHex(bytes)}
      </div>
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

/** ASCII-style Feistel round diagram. */
function FeistelDiagram() {
  return (
    <pre className="font-mono text-[0.7rem] sm:text-xs leading-snug text-gray-300 bg-[rgba(0,0,0,0.4)] rounded-lg p-4 overflow-x-auto">
{`     L_i (32-bit)         R_i (32-bit)
        │                     │
        │                     ├─► E (32 → 48 bit)
        │                     │
        │                     ▼
        │              ┌──────────────┐
        │              │   ⊕ K_i (48) │
        │              └──────┬───────┘
        │                     │
        │                     ▼
        │              ┌──────────────┐
        │              │  S-box × 8   │  (6 → 4 bit)
        │              └──────┬───────┘
        │                     │
        │                     ▼
        │              ┌──────────────┐
        │              │  P (32 → 32) │
        │              └──────┬───────┘
        │                     │
        ▼                     ▼
       ⊕ ◄───────────────────┘
        │
        ▼
   L_{i+1} = R_i        R_{i+1} = L_i ⊕ F(R_i, K_i)`}
    </pre>
  );
}

/** Visual progress bar showing 16 rounds. */
function RoundProgress({ reverse = false }: { reverse?: boolean }) {
  return (
    <div className="glass-card p-3">
      <div className="text-xs text-gray-400 uppercase tracking-widest mb-2">
        16 round{reverse ? ' (sub-key dibalik K16…K1)' : ' (K1…K16)'}
      </div>
      <div className="grid grid-cols-8 sm:grid-cols-16 gap-1">
        {Array.from({ length: 16 }, (_, i) => {
          const idx = reverse ? 16 - i : i + 1;
          return (
            <div
              key={i}
              className="viz-num h-9 rounded border border-[rgba(0,240,255,0.25)] bg-[rgba(0,240,255,0.05)] text-[#9dfaff] flex items-center justify-center text-[0.7rem] font-semibold"
            >
              R{idx}
            </div>
          );
        })}
      </div>
    </div>
  );
}
