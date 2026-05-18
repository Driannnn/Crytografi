'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import StepPlayer from './StepPlayer';

/**
 * SHA-256 visualizer.
 * Uses WebCrypto to compute the real digest, and visualizes the high-level
 * pipeline used internally:
 *   UTF-8 encode → bit padding → length suffix → 512-bit blocks → 64-round compression → 256-bit digest.
 */

const STEPS = [
  { title: 'UTF-8 Encode', desc: 'Pesan diubah jadi byte UTF-8.' },
  { title: 'Padding', desc: 'Tambah bit "1", lalu "0" hingga panjang ≡ 448 (mod 512).' },
  { title: 'Length Suffix', desc: 'Tambah panjang asli (bit) sebagai 64-bit big-endian. Total = kelipatan 512 bit.' },
  { title: 'Split 512-bit Blocks', desc: 'Tiap blok 64 byte diproses berurutan oleh fungsi kompresi.' },
  { title: '64 Rounds (per blok)', desc: 'State H₀..H₇ diperbarui via 64 ronde memakai konstanta K dan fungsi Ch/Maj/Σ/σ.' },
  { title: 'Final Digest', desc: 'H₀..H₇ digabung jadi 256-bit, di-encode hex 64-karakter.' },
];

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function bytesToHexSpaced(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(' ');
}

/**
 * Build the SHA-256 padded message visually.
 * Returns the post-padded byte array (multiple of 64 bytes).
 */
function buildPadded(messageBytes: Uint8Array): Uint8Array {
  // SHA-256 length suffix is 64 bits big-endian; for visualization we use
  // regular numbers (Number is safe for sizes up to 2^53).
  const lenBits = messageBytes.length * 8;
  // Need: bytes + 0x80 + zeros + 8 bytes length, padded to multiple of 64.
  const minLen = messageBytes.length + 1 + 8;
  const padLen = Math.ceil(minLen / 64) * 64;
  const out = new Uint8Array(padLen);
  out.set(messageBytes, 0);
  out[messageBytes.length] = 0x80;
  // last 8 bytes: big-endian length in bits
  // Split into high 32 bits and low 32 bits (avoids BigInt for ES2017 target).
  const hi = Math.floor(lenBits / 0x100000000);
  const lo = lenBits >>> 0;
  out[padLen - 8] = (hi >>> 24) & 0xff;
  out[padLen - 7] = (hi >>> 16) & 0xff;
  out[padLen - 6] = (hi >>> 8) & 0xff;
  out[padLen - 5] = hi & 0xff;
  out[padLen - 4] = (lo >>> 24) & 0xff;
  out[padLen - 3] = (lo >>> 16) & 0xff;
  out[padLen - 2] = (lo >>> 8) & 0xff;
  out[padLen - 1] = lo & 0xff;
  return out;
}

type Mode = 'encrypt' | 'decrypt';

interface Props {
  mode?: Mode;
}

export default function Sha256Visualizer({ mode = 'encrypt' }: Props) {
  const [text, setText] = useState('hello');
  const [step, setStep] = useState(0);
  const [digest, setDigest] = useState('');
  const [reverseAttempt, setReverseAttempt] = useState('');

  const messageBytes = useMemo(() => new TextEncoder().encode(text), [text]);
  const padded = useMemo(() => buildPadded(messageBytes), [messageBytes]);
  const blocks = useMemo(() => {
    const arr: Uint8Array[] = [];
    for (let i = 0; i < padded.length; i += 64) arr.push(padded.slice(i, i + 64));
    return arr;
  }, [padded]);

  // Compute real digest in browser
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (typeof window === 'undefined' || !window.crypto?.subtle) return;
        const buf = await window.crypto.subtle.digest('SHA-256', messageBytes);
        if (!cancelled) setDigest(bytesToHex(new Uint8Array(buf)));
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [messageBytes]);

  // Quick demo of avalanche: compare with text + " "
  const [avalancheDigest, setAvalancheDigest] = useState('');
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (typeof window === 'undefined' || !window.crypto?.subtle) return;
        const flipped = new TextEncoder().encode(text + ' ');
        const buf = await window.crypto.subtle.digest('SHA-256', flipped);
        if (!cancelled) setAvalancheDigest(bytesToHex(new Uint8Array(buf)));
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [text]);

  const total = STEPS.length;

  if (mode === 'decrypt') {
    return (
      <Sha256DecryptView
        text={text}
        setText={setText}
        digest={digest}
        reverseAttempt={reverseAttempt}
        setReverseAttempt={setReverseAttempt}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <label className="text-xs text-gray-400 uppercase tracking-widest">Pesan</label>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="cyber-input w-full px-3 py-2 text-sm font-mono"
        />
      </div>

      <StepPlayer
        step={step}
        total={total}
        onChange={setStep}
        speedMs={1500}
        label={`SHA-256 · ${STEPS[step].title}`}
        description={STEPS[step].desc}
      />

      {/* Pipeline */}
      <div className="grid sm:grid-cols-3 gap-2">
        {STEPS.map((s, i) => (
          <motion.div
            key={i}
            animate={{
              opacity: i === step ? 1 : i < step ? 0.85 : 0.5,
              scale: i === step ? 1.03 : 1,
            }}
            className={`glass-card p-3 text-xs ${
              i === step ? 'border border-[#b000ff] neon-glow-purple' : ''
            }`}
          >
            <div className="font-[family-name:var(--font-orbitron)] text-[#b000ff] uppercase tracking-widest mb-1">
              {i + 1}. {s.title}
            </div>
            <div className="text-gray-400 leading-snug">{s.desc}</div>
          </motion.div>
        ))}
      </div>

      {/* Step content */}
      {step === 0 && (
        <Card title="Pesan dalam UTF-8">
          <div className="font-mono text-base break-all text-[#9dfaff] leading-relaxed tracking-wider">
            <span className="text-gray-300 font-semibold">{messageBytes.length} byte:</span> {bytesToHexSpaced(messageBytes)}
          </div>
        </Card>
      )}

      {step === 1 && (
        <Card title='Setelah append "1" + zero padding'>
          <PaddedView padded={padded} originalLen={messageBytes.length} highlight="pad" />
          <p className="text-[0.65rem] text-gray-500 mt-2">
            Byte pertama setelah pesan = <span className="text-[#00f0ff]">0x80</span> (bit "1" di awal). Sisa 0x00 sampai panjang ≡ 56 (mod 64) byte.
          </p>
        </Card>
      )}

      {step === 2 && (
        <Card title="Append panjang asli (64-bit big-endian)">
          <PaddedView padded={padded} originalLen={messageBytes.length} highlight="length" />
          <p className="text-[0.65rem] text-gray-500 mt-2">
            8 byte terakhir = panjang pesan dalam bit. Total panjang sekarang = {padded.length} byte = {padded.length * 8} bit (kelipatan 512).
          </p>
        </Card>
      )}

      {step === 3 && (
        <Card title={`${blocks.length} blok 512-bit`}>
          <div className="space-y-2">
            {blocks.map((blk, i) => (
              <div
                key={i}
                className="glass-card p-3 font-mono text-sm break-all border border-[rgba(0,240,255,0.25)] tracking-wider leading-relaxed"
              >
                <div className="text-[#9dfaff] uppercase tracking-widest text-xs font-semibold mb-1.5">Blok {i + 1}</div>
                <div className="text-gray-200">{bytesToHexSpaced(blk)}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {step === 4 && (
        <Card title="64 ronde kompresi per blok">
          <div className="font-mono text-sm leading-relaxed space-y-1.5">
            <div className="text-gray-200">Inisialisasi: H₀..H₇ = konstanta turunan akar pangkat 2 dari 8 prima pertama.</div>
            <div className="text-gray-200">
              Setiap ronde t (0..63):
            </div>
            <div className="ml-4 text-[#9dfaff]">
              T₁ = h + Σ₁(e) + Ch(e,f,g) + K[t] + W[t]
            </div>
            <div className="ml-4 text-[#9dfaff]">T₂ = Σ₀(a) + Maj(a,b,c)</div>
            <div className="ml-4 text-[#9dfaff]">{`(a,b,c,d,e,f,g,h) ← (T₁+T₂, a, b, c, d+T₁, e, f, g)`}</div>
            <div className="text-gray-200 mt-2">Setelah 64 ronde, jumlahkan kembali ke H₀..H₇ (Merkle–Damgård feed-forward).</div>
          </div>
          {/* Round bar visual */}
          <div className="grid grid-cols-16 gap-0.5 mt-3">
            {Array.from({ length: 64 }).map((_, i) => (
              <motion.div
                key={i}
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.02 }}
                className="h-1.5 rounded-sm bg-gradient-to-r from-[#00f0ff] via-[#b000ff] to-[#00ff41]"
              />
            ))}
          </div>
        </Card>
      )}

      {step === 5 && (
        <Card title="Digest 256-bit (hex 64-char)">
          <div className="font-mono break-all text-base sm:text-lg leading-relaxed tracking-wider">
            <span className="text-[#7fff9d] font-semibold">{digest || '...'}</span>
          </div>
          <div className="mt-3 grid grid-cols-8 sm:grid-cols-16 gap-1.5">
            {(digest.match(/.{1,2}/g) || []).map((byte, i) => (
              <div
                key={i}
                className="viz-num h-10 rounded border border-[rgba(0,255,65,0.3)] bg-[rgba(0,255,65,0.08)] flex items-center justify-center text-sm font-semibold text-[#7fff9d]"
              >
                {byte}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Avalanche showcase */}
      <Card title="Avalanche · ubah 1 karakter, hash berbeda total">
        <div className="font-mono text-sm space-y-2 break-all leading-relaxed tracking-wide">
          <div>
            <span className="text-gray-300 font-semibold">"{text}" →</span>{' '}
            <span className="text-[#7fff9d] font-semibold">{digest || '...'}</span>
          </div>
          <div>
            <span className="text-gray-300 font-semibold">"{text} " (tambah spasi) →</span>{' '}
            <span className="text-[#dba9ff] font-semibold">{avalancheDigest || '...'}</span>
          </div>
        </div>
      </Card>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-4 space-y-2"
    >
      <div className="text-xs text-gray-400 uppercase tracking-widest">{title}</div>
      {children}
    </motion.div>
  );
}

function PaddedView({
  padded,
  originalLen,
  highlight,
}: {
  padded: Uint8Array;
  originalLen: number;
  highlight: 'pad' | 'length';
}) {
  // Show grid of bytes, color-coded
  const cells: React.ReactNode[] = [];
  const lengthStart = padded.length - 8;
  for (let i = 0; i < padded.length; i++) {
    let kind: 'msg' | 'one' | 'zero' | 'len' = 'zero';
    if (i < originalLen) kind = 'msg';
    else if (i === originalLen) kind = 'one';
    else if (i >= lengthStart) kind = 'len';

    const cls =
      kind === 'msg'
        ? 'border-[rgba(0,240,255,0.5)] bg-[rgba(0,240,255,0.1)] text-[#9dfaff]'
        : kind === 'one'
        ? 'border-[#ff6b35] bg-[rgba(255,107,53,0.2)] text-[#ffb38a]'
        : kind === 'len'
        ? `border-[#b000ff] bg-[rgba(176,0,255,0.15)] text-[#dba9ff] ${
            highlight === 'length' ? 'neon-glow-purple' : ''
          }`
        : `border-[rgba(0,240,255,0.15)] text-gray-500 ${
            highlight === 'pad' ? '' : ''
          }`;

    cells.push(
      <div
        key={i}
        className={`viz-num h-9 rounded border flex items-center justify-center text-xs font-semibold ${cls}`}
      >
        {padded[i].toString(16).padStart(2, '0')}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-16 gap-1">{cells}</div>
      <div className="flex flex-wrap gap-3 text-xs text-gray-300 font-medium">
        <Legend color="#9dfaff" label="pesan" />
        <Legend color="#ff6b35" label="0x80 (bit 1)" />
        <Legend color="#777777" label="0x00 padding" />
        <Legend color="#dba9ff" label="panjang 64-bit" />
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-block w-2 h-2 rounded-sm" style={{ background: color }} />
      {label}
    </span>
  );
}

/* ───────────────────────── DECRYPT VIEW ───────────────────────── */

function Sha256DecryptView({
  text,
  setText,
  digest,
  reverseAttempt,
  setReverseAttempt,
}: {
  text: string;
  setText: (s: string) => void;
  digest: string;
  reverseAttempt: string;
  setReverseAttempt: (s: string) => void;
}) {
  // Try to "guess" the original input — show that hashing the guess gives a
  // wildly different digest than the target unless the guess matches exactly.
  const [guessDigest, setGuessDigest] = useState('');
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (typeof window === 'undefined' || !window.crypto?.subtle) return;
        const buf = await window.crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode(reverseAttempt)
        );
        if (!cancelled) setGuessDigest(bytesToHex(new Uint8Array(buf)));
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reverseAttempt]);

  const matched = guessDigest && digest && guessDigest === digest;
  const matchingPrefix =
    digest && guessDigest
      ? (() => {
          let i = 0;
          while (i < digest.length && digest[i] === guessDigest[i]) i++;
          return i;
        })()
      : 0;

  return (
    <div className="space-y-6">
      {/* One-way warning */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-4 border border-[#ff6b35] space-y-2"
      >
        <div className="flex items-center gap-2">
          <span className="font-[family-name:var(--font-orbitron)] text-sm uppercase tracking-widest text-[#ff6b35] font-semibold">
            ⚠ SHA-256 tidak bisa di-dekripsi
          </span>
        </div>
        <p className="text-sm text-gray-300 leading-relaxed">
          SHA-256 adalah <span className="text-[#dba9ff] font-semibold">fungsi hash satu arah</span>.
          Tidak ada operasi matematis yang dapat memulihkan pesan asli dari digest. Yang bisa dilakukan
          hanyalah mencoba kandidat input lalu hash ulang dan bandingkan — itu disebut{' '}
          <span className="text-[#dba9ff] font-semibold">brute force</span> atau{' '}
          <span className="text-[#dba9ff] font-semibold">rainbow table lookup</span>, dan tidak feasible
          untuk input berkualitas tinggi.
        </p>
      </motion.div>

      {/* Original input */}
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">Pesan asli (target)</label>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
          <p className="text-[0.65rem] text-gray-500">
            Anggap saja kita hanya tahu digest-nya, dan ingin menebak input ini.
          </p>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">Tebakan</label>
          <input
            value={reverseAttempt}
            onChange={(e) => setReverseAttempt(e.target.value)}
            placeholder="coba tebak pesan asli..."
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
          <p className="text-[0.65rem] text-gray-500">
            Tiap perubahan langsung dihash dan dibandingkan dengan target.
          </p>
        </div>
      </div>

      {/* Comparison panel */}
      <div className="glass-card p-4 space-y-3">
        <div className="viz-label">Perbandingan digest</div>
        <div className="space-y-2">
          <div className="font-mono text-xs sm:text-sm break-all leading-relaxed tracking-wider">
            <div className="text-gray-300 font-semibold mb-1">Target digest</div>
            <div className="text-[#7fff9d]">{digest || '...'}</div>
          </div>
          <div className="font-mono text-xs sm:text-sm break-all leading-relaxed tracking-wider">
            <div className="text-gray-300 font-semibold mb-1">SHA-256(tebakan)</div>
            <div>
              {(guessDigest || '').split('').map((ch, i) => (
                <span
                  key={i}
                  className={
                    i < matchingPrefix ? 'text-[#7fff9d] font-semibold' : 'text-[#ff6b35]'
                  }
                >
                  {ch}
                </span>
              ))}
              {!guessDigest && <span className="text-gray-500">...</span>}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm pt-1">
          <span className="text-gray-300">Karakter cocok dari awal:</span>
          <span className="text-[#9dfaff] font-mono font-semibold">
            {matchingPrefix} / {digest.length || 64}
          </span>
          {matched ? (
            <span className="px-2 py-0.5 rounded bg-[rgba(0,255,65,0.15)] border border-[#00ff41] text-[#7fff9d] font-mono text-xs">
              ✓ digest identik · tebakan benar
            </span>
          ) : reverseAttempt ? (
            <span className="px-2 py-0.5 rounded bg-[rgba(255,107,53,0.12)] border border-[#ff6b35] text-[#ffb38a] font-mono text-xs">
              digest berbeda · tebakan belum cocok
            </span>
          ) : (
            <span className="text-gray-500 text-xs">isi tebakan untuk menguji</span>
          )}
        </div>
      </div>

      {/* Why it's hard */}
      <div className="grid sm:grid-cols-3 gap-3">
        <div className="glass-card p-3 space-y-1">
          <div className="font-[family-name:var(--font-orbitron)] text-xs uppercase tracking-widest text-[#b000ff]">
            Avalanche
          </div>
          <p className="text-xs text-gray-300 leading-snug">
            Perubahan 1 bit di input → ~50% bit digest berubah. Tidak ada cara &quot;mendekati&quot; jawaban.
          </p>
        </div>
        <div className="glass-card p-3 space-y-1">
          <div className="font-[family-name:var(--font-orbitron)] text-xs uppercase tracking-widest text-[#b000ff]">
            Pre-image resistance
          </div>
          <p className="text-xs text-gray-300 leading-snug">
            Sampai sekarang tidak ada serangan praktis untuk membalik SHA-256. Pencarian brute-force perlu rata-rata 2²⁵⁵ percobaan.
          </p>
        </div>
        <div className="glass-card p-3 space-y-1">
          <div className="font-[family-name:var(--font-orbitron)] text-xs uppercase tracking-widest text-[#b000ff]">
            Use case
          </div>
          <p className="text-xs text-gray-300 leading-snug">
            Karena itu SHA-256 dipakai untuk integritas (file checksum), digital signature, dan derivasi key
            (saat dipasangkan dengan salt + KDF seperti PBKDF2/Argon2).
          </p>
        </div>
      </div>

      {/* Practical guidance */}
      <div className="glass-card p-4 border border-[rgba(0,240,255,0.25)] space-y-2">
        <div className="viz-label">Bagaimana orang &quot;memecahkan&quot; hash dalam praktik?</div>
        <ul className="text-sm text-gray-300 space-y-1.5 list-disc pl-5 leading-relaxed">
          <li>
            <span className="text-[#9dfaff] font-semibold">Dictionary / wordlist</span>: hash tiap kata umum, bandingkan.
          </li>
          <li>
            <span className="text-[#9dfaff] font-semibold">Rainbow table</span>: tabel pre-computed (digest → input). Dilawan dengan <span className="text-[#dba9ff] font-semibold">salt</span>.
          </li>
          <li>
            <span className="text-[#9dfaff] font-semibold">GPU brute-force</span>: efektif untuk password pendek/lemah. Solusi: KDF lambat seperti Argon2/bcrypt.
          </li>
        </ul>
        <p className="text-[0.7rem] text-gray-500 leading-snug pt-1">
          Kesimpulan: &quot;dekripsi hash&quot; bukan operasi matematis. Itu pencarian. Dan kekuatan SHA-256 adalah membuat pencarian itu sangat mahal.
        </p>
      </div>
    </div>
  );
}
