'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import StepPlayer from './StepPlayer';

/**
 * RSA "toy math" visualizer.
 * Uses small primes so users can follow the math by hand:
 *   p, q → n = p·q, φ = (p-1)(q-1) → e (coprime to φ) → d = e⁻¹ mod φ
 *   encrypt: c = m^e mod n
 *   decrypt: m = c^d mod n
 *
 * Real RSA in [`src/lib/crypto/rsa.ts`](src/lib/crypto/rsa.ts) uses 2048-bit moduli + OAEP padding;
 * this visualizer is for didactic purposes only.
 */

function gcd(a: number, b: number): number {
  while (b !== 0) {
    [a, b] = [b, a % b];
  }
  return a;
}

function modPow(base: number, exp: number, mod: number): number {
  let result = 1;
  base = base % mod;
  while (exp > 0) {
    if (exp & 1) result = (result * base) % mod;
    exp = Math.floor(exp / 2);
    base = (base * base) % mod;
  }
  return result;
}

function modInverse(e: number, phi: number): number | null {
  // Extended Euclidean
  let [oldR, r] = [e, phi];
  let [oldS, s] = [1, 0];
  while (r !== 0) {
    const q = Math.floor(oldR / r);
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
  }
  if (oldR !== 1) return null;
  return ((oldS % phi) + phi) % phi;
}

type Mode = 'encrypt' | 'decrypt';

const ENCRYPT_STEPS = [
  { title: 'Pilih dua prima p, q', desc: 'Inti keamanan RSA: hasil kali p·q sulit difaktorkan jika besar.' },
  { title: 'Hitung n = p · q', desc: 'n disebut modulus, dipakai di kunci publik dan privat.' },
  { title: 'Hitung φ(n) = (p-1)(q-1)', desc: 'Banyaknya bilangan < n yang coprime dengan n.' },
  { title: 'Pilih e (eksponen publik)', desc: 'Umumnya 65537. e harus coprime dengan φ(n).' },
  { title: 'Hitung d = e⁻¹ mod φ(n)', desc: 'd adalah eksponen privat. Hanya boleh diketahui pemilik kunci.' },
  { title: 'Encrypt: c = m^e mod n', desc: 'Pesan m harus < n. Pakai kunci publik (e, n).' },
  { title: 'Verifikasi: m = c^d mod n', desc: 'Cek bahwa pemilik kunci privat dapat mengembalikan m.' },
];

const DECRYPT_STEPS = [
  { title: 'Diberikan ciphertext c', desc: 'Penerima menerima c yang dihasilkan dari kunci publik (e, n).' },
  { title: 'Ambil kunci privat (d, n)', desc: 'Hanya pemilik kunci privat yang punya d. Tanpa d, c tidak bisa dibalik.' },
  { title: 'Decrypt: m = c^d mod n', desc: 'Modular exponentiation dengan d sebagai eksponen.' },
  { title: 'Hasil m', desc: 'Bandingkan dengan plaintext asli untuk memastikan benar.' },
];

interface Props {
  mode?: Mode;
}

export default function RsaVisualizer({ mode = 'encrypt' }: Props) {
  const [p, setP] = useState(11);
  const [q, setQ] = useState(13);
  const [e, setE] = useState(7);
  const [m, setM] = useState(42);
  const [step, setStep] = useState(0);

  const isEnc = mode === 'encrypt';
  const STEPS = isEnc ? ENCRYPT_STEPS : DECRYPT_STEPS;
  // Parent remounts on mode change (key={`${active}-${mode}`}), so step state
  // resets naturally without a separate effect.

  const isPrime = (x: number): boolean => {
    if (x < 2) return false;
    for (let i = 2; i * i <= x; i++) if (x % i === 0) return false;
    return true;
  };

  const valid = isPrime(p) && isPrime(q) && p !== q;
  const n = p * q;
  const phi = (p - 1) * (q - 1);
  const eValid = valid && e > 1 && e < phi && gcd(e, phi) === 1;
  const d = eValid ? modInverse(e, phi) : null;
  const mValid = m >= 0 && m < n;

  const c = useMemo(() => (eValid && mValid ? modPow(m, e, n) : null), [eValid, mValid, m, e, n]);
  const decrypted = useMemo(
    () => (d !== null && c !== null ? modPow(c, d, n) : null),
    [c, d, n]
  );

  if (!isEnc) {
    return (
      <RsaDecryptView
        p={p}
        q={q}
        e={e}
        m={m}
        n={n}
        phi={phi}
        valid={valid}
        eValid={eValid}
        d={d}
        c={c}
        decrypted={decrypted}
        step={step}
        setStep={setStep}
        setP={setP}
        setQ={setQ}
        setE={setE}
        setM={setM}
        isPrime={isPrime}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-4 gap-3">
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">p (prima)</label>
          <input
            type="number"
            value={p}
            onChange={(ev) => {
              setP(Number(ev.target.value) || 0);
              setStep(0);
            }}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
          <p className={`text-[0.65rem] ${isPrime(p) ? 'text-gray-500' : 'text-[#ff6b35]'}`}>
            {isPrime(p) ? 'prima ✓' : 'bukan prima'}
          </p>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">q (prima)</label>
          <input
            type="number"
            value={q}
            onChange={(ev) => {
              setQ(Number(ev.target.value) || 0);
              setStep(0);
            }}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
          <p className={`text-[0.65rem] ${isPrime(q) && q !== p ? 'text-gray-500' : 'text-[#ff6b35]'}`}>
            {isPrime(q) && q !== p ? 'prima ✓' : p === q ? 'p ≠ q!' : 'bukan prima'}
          </p>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">e</label>
          <input
            type="number"
            value={e}
            onChange={(ev) => {
              setE(Number(ev.target.value) || 0);
              setStep(0);
            }}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
          <p className={`text-[0.65rem] ${eValid ? 'text-gray-500' : 'text-[#ff6b35]'}`}>
            {eValid ? `gcd(e, φ)=1 ✓` : 'pilih e coprime dgn φ'}
          </p>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">m (pesan, 0 ≤ m &lt; n)</label>
          <input
            type="number"
            value={m}
            onChange={(ev) => {
              setM(Number(ev.target.value) || 0);
              setStep(0);
            }}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
          <p className={`text-[0.65rem] ${mValid ? 'text-gray-500' : 'text-[#ff6b35]'}`}>
            n = {valid ? n : '—'}
          </p>
        </div>
      </div>

      <StepPlayer
        step={step}
        total={STEPS.length}
        onChange={setStep}
        speedMs={1500}
        label={`RSA · ${STEPS[step].title}`}
        description={STEPS[step].desc}
      />

      {!valid && (
        <div className="glass-card p-3 border border-[#ff6b35] text-sm text-[#ff6b35] font-mono">
          p dan q harus prima berbeda agar RSA valid.
        </div>
      )}

      {/* Math board */}
      <div className="glass-card p-5 font-mono text-base space-y-3 leading-relaxed tracking-wide">
        <Row
          show
          highlight={step >= 0}
          label="p"
          value={`${p}${isPrime(p) ? '' : ' (✗)'}`}
          color="text-[#00f0ff]"
        />
        <Row
          show
          highlight={step >= 0}
          label="q"
          value={`${q}${isPrime(q) ? '' : ' (✗)'}`}
          color="text-[#00f0ff]"
        />
        <Row
          show={step >= 1}
          highlight={step === 1}
          label="n = p · q"
          value={`${p} · ${q} = ${n}`}
          color="text-[#00ff41]"
        />
        <Row
          show={step >= 2}
          highlight={step === 2}
          label="φ(n) = (p-1)(q-1)"
          value={`${p - 1} · ${q - 1} = ${phi}`}
          color="text-[#00ff41]"
        />
        <Row
          show={step >= 3}
          highlight={step === 3}
          label="e"
          value={`${e}${eValid ? '' : ' (gcd ≠ 1)'}`}
          color="text-[#b000ff]"
        />
        <Row
          show={step >= 4}
          highlight={step === 4}
          label="d = e⁻¹ mod φ"
          value={d !== null ? `${d} (cek: e·d mod φ = ${(e * d) % phi})` : '—'}
          color="text-[#b000ff]"
        />
        <Row
          show={step >= 5}
          highlight={step === 5}
          label="c = m^e mod n"
          value={c !== null ? `${m}^${e} mod ${n} = ${c}` : '—'}
          color="text-[#00ff41]"
        />
        <Row
          show={step >= 6}
          highlight={step === 6}
          label="m' = c^d mod n"
          value={
            decrypted !== null
              ? `${c}^${d} mod ${n} = ${decrypted}${decrypted === m ? ' ✓' : ' (✗)'}`
              : '—'
          }
          color="text-[#00ff41]"
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="glass-card p-3 border border-[rgba(0,240,255,0.3)]">
          <div className="text-xs uppercase tracking-widest text-[#00f0ff] mb-1">Public Key</div>
          <div className="font-mono text-sm">(e = {e}, n = {n})</div>
          <div className="text-[0.65rem] text-gray-500 mt-1">Aman dibagikan ke siapapun.</div>
        </div>
        <div className="glass-card p-3 border border-[rgba(176,0,255,0.3)]">
          <div className="text-xs uppercase tracking-widest text-[#b000ff] mb-1">Private Key</div>
          <div className="font-mono text-sm">(d = {d ?? '—'}, n = {n})</div>
          <div className="text-[0.65rem] text-gray-500 mt-1">Wajib dijaga rahasia. Tanpa d, c tidak bisa dibalik.</div>
        </div>
      </div>

      <p className="text-[0.7rem] text-gray-500 leading-snug">
        Catatan: implementasi nyata di project ini ([`rsa.ts`](src/lib/crypto/rsa.ts:1)) memakai modulus 2048-bit
        dan padding OAEP-SHA256, bukan textbook RSA. Visualizer ini hanya untuk memahami matematikanya.
      </p>
    </div>
  );
}

function Row({
  show,
  highlight,
  label,
  value,
  color,
}: {
  show: boolean;
  highlight: boolean;
  label: string;
  value: string;
  color: string;
}) {
  if (!show) return null;
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      className={`flex flex-wrap items-baseline gap-3 ${
        highlight ? 'rounded-md px-3 py-1.5 bg-[rgba(0,240,255,0.08)] border border-[rgba(0,240,255,0.25)]' : ''
      }`}
    >
      <span className="text-gray-300 font-semibold w-40 sm:w-44">{label}</span>
      <span className={`${color} font-semibold`}>{value}</span>
    </motion.div>
  );
}

/* ───────────────────────── DECRYPT VIEW ───────────────────────── */

function RsaDecryptView({
  p,
  q,
  e,
  m,
  n,
  phi,
  valid,
  eValid,
  d,
  c,
  decrypted,
  step,
  setStep,
  setP,
  setQ,
  setE,
  setM,
  isPrime,
}: {
  p: number;
  q: number;
  e: number;
  m: number;
  n: number;
  phi: number;
  valid: boolean;
  eValid: boolean;
  d: number | null;
  c: number | null;
  decrypted: number | null;
  step: number;
  setStep: (n: number) => void;
  setP: (n: number) => void;
  setQ: (n: number) => void;
  setE: (n: number) => void;
  setM: (n: number) => void;
  isPrime: (x: number) => boolean;
}) {
  const success = decrypted !== null && decrypted === m;
  const total = DECRYPT_STEPS.length;

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-4 gap-3">
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">p (prima)</label>
          <input
            type="number"
            value={p}
            onChange={(ev) => {
              setP(Number(ev.target.value) || 0);
              setStep(0);
            }}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
          <p className={`text-[0.65rem] ${isPrime(p) ? 'text-gray-500' : 'text-[#ff6b35]'}`}>
            {isPrime(p) ? 'prima ✓' : 'bukan prima'}
          </p>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">q (prima)</label>
          <input
            type="number"
            value={q}
            onChange={(ev) => {
              setQ(Number(ev.target.value) || 0);
              setStep(0);
            }}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
          <p className={`text-[0.65rem] ${isPrime(q) && q !== p ? 'text-gray-500' : 'text-[#ff6b35]'}`}>
            {isPrime(q) && q !== p ? 'prima ✓' : p === q ? 'p ≠ q!' : 'bukan prima'}
          </p>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">e</label>
          <input
            type="number"
            value={e}
            onChange={(ev) => {
              setE(Number(ev.target.value) || 0);
              setStep(0);
            }}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
          <p className={`text-[0.65rem] ${eValid ? 'text-gray-500' : 'text-[#ff6b35]'}`}>
            {eValid ? `gcd(e, φ)=1 ✓` : 'pilih e coprime dgn φ'}
          </p>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">m (pesan asli)</label>
          <input
            type="number"
            value={m}
            onChange={(ev) => {
              setM(Number(ev.target.value) || 0);
              setStep(0);
            }}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
          <p className="text-[0.65rem] text-gray-500">n = {valid ? n : '—'}</p>
        </div>
      </div>

      <StepPlayer
        step={step}
        total={total}
        onChange={setStep}
        speedMs={1500}
        label={`RSA · Dekripsi · ${DECRYPT_STEPS[step].title}`}
        description={DECRYPT_STEPS[step].desc}
      />

      {!valid && (
        <div className="glass-card p-3 border border-[#ff6b35] text-sm text-[#ff6b35] font-mono">
          p dan q harus prima berbeda agar RSA valid.
        </div>
      )}

      {/* Pipeline cards */}
      <div className="grid sm:grid-cols-4 gap-2">
        {DECRYPT_STEPS.map((s, i) => (
          <motion.div
            key={i}
            animate={{
              scale: i === step ? 1.03 : 1,
              opacity: i === step ? 1 : i < step ? 0.85 : 0.55,
            }}
            className={`glass-card p-3 text-xs ${
              i === step ? 'border border-[#b000ff] neon-glow-purple' : ''
            }`}
          >
            <div className="font-[family-name:var(--font-orbitron)] text-[#dba9ff] uppercase tracking-widest mb-1">
              {i + 1}. {s.title}
            </div>
            <div className="text-gray-400 leading-snug">{s.desc}</div>
          </motion.div>
        ))}
      </div>

      {/* Math board */}
      <div className="glass-card p-5 font-mono text-base space-y-3 leading-relaxed tracking-wide">
        <Row
          show
          highlight={step === 0}
          label="ciphertext c"
          value={c !== null ? `${c}` : '—'}
          color="text-[#7fff9d]"
        />
        <Row
          show={step >= 1}
          highlight={step === 1}
          label="private key (d, n)"
          value={d !== null ? `(${d}, ${n})` : '—'}
          color="text-[#b000ff]"
        />
        <Row
          show={step >= 2}
          highlight={step === 2}
          label="m = c^d mod n"
          value={
            decrypted !== null && c !== null && d !== null
              ? `${c}^${d} mod ${n} = ${decrypted}`
              : '—'
          }
          color="text-[#00ff41]"
        />
        <Row
          show={step >= 3}
          highlight={step === 3}
          label="hasil"
          value={
            decrypted !== null
              ? `${decrypted}${success ? ' ✓ (cocok dengan m asli)' : ' (✗ tidak cocok)'}`
              : '—'
          }
          color={success ? 'text-[#7fff9d]' : 'text-[#ff6b35]'}
        />
      </div>

      {/* Final result card */}
      {step >= total - 1 && decrypted !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={`glass-card p-4 border ${success ? 'border-[#00ff41]' : 'border-[#ff6b35]'}`}
        >
          <div className="viz-label mb-2">Hasil dekripsi</div>
          <div className="font-mono text-xl break-all tracking-wider">
            <span className="text-[#7fff9d] font-semibold">{c}</span>
            <span className="text-[#9dfaff] mx-2 font-bold">→</span>
            <span className={success ? 'text-[#7fff9d] font-semibold' : 'text-[#ff6b35] font-semibold'}>
              {decrypted}
            </span>
            <span className="text-gray-400 mx-2">·</span>
            <span className="text-gray-300 text-sm">m asli = {m}</span>
          </div>
        </motion.div>
      )}

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="glass-card p-3 border border-[rgba(0,240,255,0.3)]">
          <div className="text-xs uppercase tracking-widest text-[#00f0ff] mb-1">Public Key</div>
          <div className="font-mono text-sm">(e = {e}, n = {n})</div>
          <div className="text-[0.65rem] text-gray-500 mt-1">
            Dipakai pengirim untuk membuat c. Tidak rahasia.
          </div>
        </div>
        <div className="glass-card p-3 border border-[rgba(176,0,255,0.3)]">
          <div className="text-xs uppercase tracking-widest text-[#b000ff] mb-1">Private Key</div>
          <div className="font-mono text-sm">(d = {d ?? '—'}, n = {n})</div>
          <div className="text-[0.65rem] text-gray-500 mt-1">
            Hanya pemilik kunci privat yang bisa menjalankan c^d mod n.
          </div>
        </div>
      </div>

      <p className="text-[0.7rem] text-gray-500 leading-snug">
        Catatan: di praktik nyata, dekripsi RSA pakai padding OAEP + modulus 2048-bit untuk mencegah serangan
        seperti chosen-ciphertext. Visualizer ini hanya menggambarkan inti matematikanya.
      </p>
    </div>
  );
}
