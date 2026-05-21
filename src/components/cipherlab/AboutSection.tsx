'use client';

import { motion } from 'framer-motion';
import { Lock, Unlock, Key, Hash, Shield, Zap, BookOpen } from 'lucide-react';

const algorithms = [
  {
    name: 'Caesar Cipher',
    icon: Lock,
    color: '#00f0ff',
    bgColor: 'rgba(0, 240, 255, 0.1)',
    borderColor: 'rgba(0, 240, 255, 0.2)',
    description: 'Salah satu teknik enkripsi tertua dan paling sederhana. Dinamai dari Julius Caesar, yang menggunakannya untuk korespondensi militer.',
    howItWorks: 'Setiap huruf dalam plaintext digeser sejumlah posisi tetap dalam alfabet. Misalnya, dengan pergeseran 3, A menjadi D, B menjadi E, dan seterusnya. Pergeseran ini berputar, sehingga Z menjadi C.',
    type: 'Simetris • Substitusi',
    security: 'Rendah',
  },
  {
    name: 'Vigenère Cipher',
    icon: Key,
    color: '#00ff41',
    bgColor: 'rgba(0, 255, 65, 0.1)',
    borderColor: 'rgba(0, 255, 65, 0.2)',
    description: 'Cipher substitusi polialfabet yang menggunakan kata kunci untuk menentukan nilai pergeseran berbeda untuk setiap huruf, membuatnya lebih tahan terhadap analisis frekuensi.',
    howItWorks: 'Kata kunci diulang agar sesuai dengan panjang plaintext. Setiap huruf dalam plaintext digeser dengan nilai posisi huruf kata kunci yang bersangkutan (A=0, B=1, dst). Ini menciptakan beberapa alfabet substitusi.',
    type: 'Simetris • Polialfabet',
    security: 'Sedang',
  },
  {
    name: 'Rail Fence Cipher',
    icon: Zap,
    color: '#b000ff',
    bgColor: 'rgba(176, 0, 255, 0.1)',
    borderColor: 'rgba(176, 0, 255, 0.2)',
    description: 'Cipher transposisi yang menyusun ulang urutan karakter, bukan menggantinya. Teks ditulis dalam pola zigzag di beberapa "rel".',
    howItWorks: 'Plaintext ditulis secara diagonal pada rel-rel berurutan dari pagar imajiner, lalu dibaca baris demi baris. Misalnya, dengan 3 rel, "HELLO WORLD" ditulis dalam zigzag di 3 baris, kemudian dibaca setiap baris secara berurutan.',
    type: 'Simetris • Transposisi',
    security: 'Rendah',
  },
  {
    name: 'Enkripsi AES',
    icon: Shield,
    color: '#00f0ff',
    bgColor: 'rgba(0, 240, 255, 0.1)',
    borderColor: 'rgba(0, 240, 255, 0.2)',
    description: 'Advanced Encryption Standard (AES) adalah cipher blok simetris yang diadopsi oleh pemerintah AS dan digunakan secara luas di seluruh dunia. Beroperasi pada blok 128-bit dengan kunci 256-bit.',
    howItWorks: 'AES menggunakan jaringan substitusi-permutasi dengan beberapa putaran transformasi. Plaintext dibagi menjadi blok-blok 128-bit, dan setiap blok melalui operasi SubBytes, ShiftRows, MixColumns, dan AddRoundKey. Kunci 256-bit memberikan 14 putaran enkripsi.',
    type: 'Simetris • Cipher Blok',
    security: 'Sangat Tinggi',
  },
  {
    name: 'Enkripsi DES (3DES-EDE)',
    icon: Key,
    color: '#00ff41',
    bgColor: 'rgba(0, 255, 65, 0.1)',
    borderColor: 'rgba(0, 255, 65, 0.2)',
    description: 'Data Encryption Standard (DES) adalah cipher blok simetris klasik yang dipakai luas dari 1977 hingga akhir 1990-an. Karena kunci 56-bit terlalu pendek untuk standar modern, project ini memakai varian Triple-DES (3DES-EDE): tiga DES berturut-turut dengan tiga sub-key untuk meningkatkan keamanan efektif.',
    howItWorks: 'Plaintext dipecah menjadi blok 64-bit lalu di-padding PKCS#7. Tiap blok melewati 16 putaran Feistel: split L|R, expansion 32→48, XOR sub-key, 8 S-box, permutasi P, swap. 3DES menjalankan E-D-E (encrypt-decrypt-encrypt) dengan K1, K2, K3 sehingga rumusnya C = E_K3(D_K2(E_K1(P))). Mode CBC merangkai blok dengan IV 8-byte acak.',
    type: 'Simetris • Cipher Blok (Feistel)',
    security: 'Sedang (legacy)',
  },
  {
    name: 'Hash SHA-256',
    icon: Hash,
    color: '#b000ff',
    bgColor: 'rgba(176, 0, 255, 0.1)',
    borderColor: 'rgba(176, 0, 255, 0.2)',
    description: 'Fungsi hash kriptografi yang menghasilkan nilai hash berukuran tetap 256-bit (32-byte). Bersifat satu arah, artinya data asli tidak dapat dipulihkan dari hash.',
    howItWorks: 'Pesan input di-padding dan dibagi menjadi blok-blok 512-bit. Setiap blok melalui 64 putaran pemrosesan menggunakan operasi logika, rotasi, dan konstanta yang telah ditentukan. Outputnya adalah string heksadesimal 64 karakter yang secara unik merepresentasikan input.',
    type: 'Satu Arah • Fungsi Hash',
    security: 'Sangat Tinggi',
  },
];

export default function AboutSection() {
  return (
    <section className="relative py-8 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[rgba(176,0,255,0.2)] bg-[rgba(176,0,255,0.05)] mb-4">
            <BookOpen className="w-4 h-4 text-[#b000ff]" />
            <span className="text-[#b000ff] text-xs font-[family-name:var(--font-orbitron)] tracking-widest uppercase">
              Basis Pengetahuan
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-[family-name:var(--font-orbitron)] font-bold gradient-text mb-4">
            Tentang Kriptografi
          </h2>
          <p className="text-gray-400 text-base sm:text-lg max-w-2xl mx-auto">
            Kriptografi adalah praktik dan studi tentang teknik untuk komunikasi yang aman di hadapan pihak lawan.
            Mengubah data yang dapat dibaca (plaintext) menjadi format yang tidak dapat dibaca (ciphertext) dan sebaliknya.
          </p>
        </motion.div>

        {/* What is Cryptography */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="glass-card p-6 sm:p-8 mb-10 gradient-border"
        >
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-[rgba(0,240,255,0.1)] flex items-center justify-center flex-shrink-0">
              <Lock className="w-6 h-6 text-[#00f0ff]" />
            </div>
            <div>
              <h3 className="font-[family-name:var(--font-orbitron)] text-lg font-bold text-white mb-3">
                Apa Itu Kriptografi?
              </h3>
              <p className="text-gray-400 text-sm leading-relaxed mb-4">
                Kriptografi adalah ilmu untuk mengamankan informasi dengan mengubahnya menjadi format yang tidak terbaca.
                Kata ini berasal dari bahasa Yunani <span className="text-[#00f0ff]">kryptos</span> (tersembunyi) dan{' '}
                <span className="text-[#00f0ff]">graphein</span> (menulis). Kriptografi modern menggunakan algoritma
                matematis untuk mengenkripsi dan mendekripsi data, menjamin kerahasiaan, integritas, otentikasi, dan
                anti-penyangkalan.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Kerahasiaan', desc: 'Hanya pihak berwenang yang dapat membaca data' },
                  { label: 'Integritas', desc: 'Data tidak dapat dimodifikasi tanpa diketahui' },
                  { label: 'Otentikasi', desc: 'Memverifikasi identitas pihak yang terlibat' },
                  { label: 'Anti-penyangkalan', desc: 'Tidak dapat menyangkal telah mengirim pesan' },
                ].map((item) => (
                  <div key={item.label} className="p-3 rounded-lg bg-[rgba(0,240,255,0.05)] border border-[rgba(0,240,255,0.1)]">
                    <div className="text-[#00f0ff] text-xs font-[family-name:var(--font-orbitron)] font-semibold mb-1">{item.label}</div>
                    <div className="text-gray-500 text-[10px]">{item.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Algorithm Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {algorithms.map((algo, index) => (
            <motion.div
              key={algo.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * index, duration: 0.5 }}
              className="glass-card glass-card-hover p-6"
            >
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center"
                  style={{ background: algo.bgColor, border: `1px solid ${algo.borderColor}` }}
                >
                  <algo.icon className="w-5 h-5" style={{ color: algo.color }} />
                </div>
                <div>
                  <h3 className="font-[family-name:var(--font-orbitron)] text-sm font-bold text-white">{algo.name}</h3>
                  <span className="text-[10px] text-gray-500 font-[family-name:var(--font-orbitron)] tracking-wider uppercase">
                    {algo.type}
                  </span>
                </div>
                <div className="ml-auto">
                  <span
                    className="cyber-badge"
                    style={{
                      background: algo.bgColor,
                      color: algo.color,
                      border: `1px solid ${algo.borderColor}`,
                    }}
                  >
                    {algo.security}
                  </span>
                </div>
              </div>

              <p className="text-gray-400 text-sm leading-relaxed mb-3">{algo.description}</p>

              <div className="p-3 rounded-lg bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.03)]">
                <div className="text-[10px] font-[family-name:var(--font-orbitron)] tracking-wider uppercase text-gray-500 mb-1">
                  Cara Kerja
                </div>
                <p className="text-gray-500 text-xs leading-relaxed">{algo.howItWorks}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Encryption vs Decryption */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.5 }}
          className="mt-10 glass-card p-6 sm:p-8 gradient-border"
        >
          <h3 className="font-[family-name:var(--font-orbitron)] text-lg font-bold text-white mb-6 text-center">
            Enkripsi vs Dekripsi
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="p-4 rounded-lg bg-[rgba(0,255,65,0.05)] border border-[rgba(0,255,65,0.15)]">
              <div className="flex items-center gap-2 mb-3">
                <Lock className="w-5 h-5 text-[#00ff41]" />
                <h4 className="font-[family-name:var(--font-orbitron)] text-sm font-semibold text-[#00ff41]">Enkripsi</h4>
              </div>
              <p className="text-gray-400 text-sm leading-relaxed">
                Proses mengubah plaintext menjadi ciphertext menggunakan algoritma dan kunci.
                Data terenkripsi tampak sebagai karakter acak dan tidak terbaca tanpa kunci yang benar.
              </p>
              <div className="mt-3 p-2 rounded bg-[rgba(0,0,0,0.3)] text-xs font-mono">
                <span className="text-white">Hello</span>
                <span className="text-[#00ff41] mx-2">→</span>
                <span className="text-[#00ff41]">Uryyb</span>
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[rgba(0,240,255,0.05)] border border-[rgba(0,240,255,0.15)]">
              <div className="flex items-center gap-2 mb-3">
                <Unlock className="w-5 h-5 text-[#00f0ff]" />
                <h4 className="font-[family-name:var(--font-orbitron)] text-sm font-semibold text-[#00f0ff]">Dekripsi</h4>
              </div>
              <p className="text-gray-400 text-sm leading-relaxed">
                Proses kebalikan, yaitu mengubah ciphertext kembali menjadi plaintext yang terbaca menggunakan algoritma
                yang sama dan kunci yang benar. Tanpa kunci, dekripsi tidak mungkin dilakukan secara komputasi.
              </p>
              <div className="mt-3 p-2 rounded bg-[rgba(0,0,0,0.3)] text-xs font-mono">
                <span className="text-[#00f0ff]">Uryyb</span>
                <span className="text-[#00f0ff] mx-2">→</span>
                <span className="text-white">Hello</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
