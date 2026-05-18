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
    description: 'One of the oldest and simplest encryption techniques. Named after Julius Caesar, who used it for military correspondence.',
    howItWorks: 'Each letter in the plaintext is shifted by a fixed number of positions down the alphabet. For example, with a shift of 3, A becomes D, B becomes E, and so on. The shift wraps around, so Z becomes C.',
    type: 'Symmetric • Substitution',
    security: 'Low',
  },
  {
    name: 'Vigenère Cipher',
    icon: Key,
    color: '#00ff41',
    bgColor: 'rgba(0, 255, 65, 0.1)',
    borderColor: 'rgba(0, 255, 65, 0.2)',
    description: 'A polyalphabetic substitution cipher that uses a keyword to determine different shift values for each letter, making it more resistant to frequency analysis.',
    howItWorks: 'The keyword is repeated to match the length of the plaintext. Each letter in the plaintext is shifted by the position value of the corresponding keyword letter (A=0, B=1, etc.). This creates multiple substitution alphabets.',
    type: 'Symmetric • Polyalphabetic',
    security: 'Medium',
  },
  {
    name: 'Rail Fence Cipher',
    icon: Zap,
    color: '#b000ff',
    bgColor: 'rgba(176, 0, 255, 0.1)',
    borderColor: 'rgba(176, 0, 255, 0.2)',
    description: 'A transposition cipher that rearranges the order of characters rather than substituting them. The text is written in a zigzag pattern across multiple "rails".',
    howItWorks: 'The plaintext is written diagonally on successive rails of an imaginary fence, then read off row by row. For example, with 3 rails, "HELLO WORLD" writes in a zigzag across 3 lines, then reads each line sequentially.',
    type: 'Symmetric • Transposition',
    security: 'Low',
  },
  {
    name: 'AES Encryption',
    icon: Shield,
    color: '#00f0ff',
    bgColor: 'rgba(0, 240, 255, 0.1)',
    borderColor: 'rgba(0, 240, 255, 0.2)',
    description: 'The Advanced Encryption Standard (AES) is a symmetric block cipher adopted by the U.S. government and widely used worldwide. It operates on 128-bit blocks with 256-bit keys.',
    howItWorks: 'AES uses a substitution-permutation network with multiple rounds of transformation. The plaintext is divided into 128-bit blocks, and each block undergoes SubBytes, ShiftRows, MixColumns, and AddRoundKey operations. A 256-bit key provides 14 rounds of encryption.',
    type: 'Symmetric • Block Cipher',
    security: 'Very High',
  },
  {
    name: 'RSA Encryption',
    icon: Key,
    color: '#00ff41',
    bgColor: 'rgba(0, 255, 65, 0.1)',
    borderColor: 'rgba(0, 255, 65, 0.2)',
    description: 'An asymmetric cryptographic algorithm based on the mathematical difficulty of factoring the product of two large prime numbers. Uses a public key for encryption and a private key for decryption.',
    howItWorks: 'Two keys are generated: a public key (shared openly) and a private key (kept secret). Data encrypted with the public key can only be decrypted with the private key. This implementation uses 2048-bit keys with OAEP padding for security.',
    type: 'Asymmetric • Public Key',
    security: 'Very High',
  },
  {
    name: 'SHA-256 Hash',
    icon: Hash,
    color: '#b000ff',
    bgColor: 'rgba(176, 0, 255, 0.1)',
    borderColor: 'rgba(176, 0, 255, 0.2)',
    description: 'A cryptographic hash function that produces a fixed-size 256-bit (32-byte) hash value. It is one-way, meaning the original data cannot be recovered from the hash.',
    howItWorks: 'The input message is padded and divided into 512-bit blocks. Each block undergoes 64 rounds of processing using logical operations, rotations, and predefined constants. The output is a 64-character hexadecimal string that uniquely represents the input.',
    type: 'One-way • Hash Function',
    security: 'Very High',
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
              Knowledge Base
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-[family-name:var(--font-orbitron)] font-bold gradient-text mb-4">
            About Cryptography
          </h2>
          <p className="text-gray-400 text-base sm:text-lg max-w-2xl mx-auto">
            Cryptography is the practice and study of techniques for secure communication in the presence of adversaries.
            It transforms readable data (plaintext) into an unreadable format (ciphertext) and back.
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
                What is Cryptography?
              </h3>
              <p className="text-gray-400 text-sm leading-relaxed mb-4">
                Cryptography is the science of securing information by transforming it into an unreadable format.
                The word comes from the Greek <span className="text-[#00f0ff]">kryptos</span> (hidden) and{' '}
                <span className="text-[#00f0ff]">graphein</span> (writing). Modern cryptography uses mathematical
                algorithms to encrypt and decrypt data, ensuring confidentiality, integrity, authentication, and
                non-repudiation.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Confidentiality', desc: 'Only authorized parties can read data' },
                  { label: 'Integrity', desc: 'Data cannot be modified unnoticed' },
                  { label: 'Authentication', desc: 'Verify identity of parties' },
                  { label: 'Non-repudiation', desc: 'Cannot deny sending a message' },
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
                  How It Works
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
            Encryption vs Decryption
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="p-4 rounded-lg bg-[rgba(0,255,65,0.05)] border border-[rgba(0,255,65,0.15)]">
              <div className="flex items-center gap-2 mb-3">
                <Lock className="w-5 h-5 text-[#00ff41]" />
                <h4 className="font-[family-name:var(--font-orbitron)] text-sm font-semibold text-[#00ff41]">Encryption</h4>
              </div>
              <p className="text-gray-400 text-sm leading-relaxed">
                The process of converting plaintext into ciphertext using an algorithm and a key.
                The encrypted data appears as random characters and is unreadable without the correct key.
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
                <h4 className="font-[family-name:var(--font-orbitron)] text-sm font-semibold text-[#00f0ff]">Decryption</h4>
              </div>
              <p className="text-gray-400 text-sm leading-relaxed">
                The reverse process of converting ciphertext back into readable plaintext using the same algorithm
                and the correct key. Without the key, decryption is computationally infeasible.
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
