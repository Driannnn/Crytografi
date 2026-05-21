'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { encrypt, decrypt, AlgorithmType } from '@/lib/crypto';
import { useHistoryStore } from '@/lib/history-store';
import {
  Lock,
  Unlock,
  Key,
  Copy,
  RotateCcw,
  Hash,
  ChevronDown,
  ChevronUp,
  Check,
  Loader2,
  AlertCircle,
  Shield,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';



interface CryptoFormProps {
  onOperationComplete: () => void;
}

const algorithms: { id: AlgorithmType; name: string; desc: string; needsKey: boolean; keyLabel: string; keyPlaceholder: string; icon: typeof Lock }[] = [
  { id: 'caesar', name: 'Caesar Cipher', desc: 'Simple shift substitution cipher', needsKey: true, keyLabel: 'Shift Number', keyPlaceholder: 'Enter shift (e.g., 3)', icon: Lock },
  { id: 'vigenere', name: 'Vigenère Cipher', desc: 'Polyalphabetic cipher with keyword', needsKey: true, keyLabel: 'Keyword', keyPlaceholder: 'Enter keyword (letters only)', icon: Lock },
  { id: 'railfence', name: 'Rail Fence Cipher', desc: 'Transposition cipher with zigzag pattern', needsKey: true, keyLabel: 'Number of Rails', keyPlaceholder: 'Enter rails (≥2)', icon: Lock },
  { id: 'aes', name: 'AES Encryption', desc: 'Advanced Encryption Standard (256-bit)', needsKey: true, keyLabel: 'Passphrase', keyPlaceholder: 'Enter passphrase', icon: Shield },
  { id: 'rsa', name: 'RSA Encryption', desc: 'Asymmetric encryption (2048-bit)', needsKey: false, keyLabel: 'Public/Private Key', keyPlaceholder: 'Leave empty to auto-generate', icon: Shield },
  { id: 'sha256', name: 'SHA-256 Hash', desc: 'One-way cryptographic hash function', needsKey: false, keyLabel: '', keyPlaceholder: '', icon: Hash },
];

export default function CryptoForm({ onOperationComplete }: CryptoFormProps) {
  const [text, setText] = useState('');
  const [key, setKey] = useState('');
  const [algorithm, setAlgorithm] = useState<AlgorithmType>('caesar');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [showKeys, setShowKeys] = useState(false);
  const [rsaPublicKey, setRsaPublicKey] = useState('');
  const [rsaPrivateKey, setRsaPrivateKey] = useState('');
  const { toast } = useToast();
  const addRecord = useHistoryStore((s) => s.addRecord);

  const selectedAlgo = algorithms.find((a) => a.id === algorithm)!;
  const isSha256 = algorithm === 'sha256';
  const isRsa = algorithm === 'rsa';

  const handleSubmit = useCallback((action: 'encrypt' | 'decrypt') => {
    // Validation
    if (!text.trim()) {
      setError('Please enter text to process');
      return;
    }

    if (selectedAlgo.needsKey && !key.trim() && !isRsa) {
      setError(`Key is required for ${selectedAlgo.name}`);
      return;
    }

    if (algorithm === 'caesar' && key.trim() && isNaN(Number(key))) {
      setError('Caesar cipher key must be a number');
      return;
    }

    if (algorithm === 'vigenere' && key.trim() && !/^[a-zA-Z]+$/.test(key)) {
      setError('Vigenère cipher key must contain only letters');
      return;
    }

    if (algorithm === 'railfence' && key.trim() && (isNaN(Number(key)) || Number(key) < 2)) {
      setError('Rail Fence key must be a number ≥ 2');
      return;
    }

    if (action === 'decrypt' && isRsa && !key.trim()) {
      setError('Private key is required for RSA decryption');
      return;
    }

    setError('');
    setLoading(true);
    setResult('');
    setRsaPublicKey('');
    setRsaPrivateKey('');
    setShowKeys(false);

    try {
      let data;
      if (action === 'encrypt') {
        data = encrypt(text, algorithm, key);
      } else {
        data = decrypt(text, algorithm, key);
      }

      setResult(data.result);
      if (data.publicKey) {
        setRsaPublicKey(data.publicKey);
      }
      if (data.privateKey) {
        setRsaPrivateKey(data.privateKey);
        setShowKeys(true);
      }

      // Save to in-memory history
      addRecord({
        plainText: text,
        encryptedText: data.result,
        algorithm,
        action: data.action,
        key: key || null,
      });

      onOperationComplete();

      toast({
        title: action === 'encrypt' ? 'Encrypted Successfully' : 'Decrypted Successfully',
        description: `${selectedAlgo.name} ${action}ion complete`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Operation failed';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [text, key, algorithm, selectedAlgo, isRsa, addRecord, onOperationComplete, toast]);

  const handleCopy = useCallback(async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({
        title: 'Copied!',
        description: 'Result copied to clipboard',
      });
    } catch {
      toast({
        title: 'Copy Failed',
        description: 'Could not copy to clipboard',
        variant: 'destructive',
      });
    }
  }, [result, toast]);

  const handleReset = useCallback(() => {
    setText('');
    setKey('');
    setResult('');
    setError('');
    setRsaPublicKey('');
    setRsaPrivateKey('');
    setShowKeys(false);
  }, []);

  return (
    <section className="relative py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="gradient-border"
        >
          <div className="glass-card p-6 sm:p-8">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-[rgba(0,240,255,0.1)] flex items-center justify-center">
                <Lock className="w-5 h-5 text-[#00f0ff]" />
              </div>
              <div>
                <h2 className="font-[family-name:var(--font-orbitron)] text-lg font-bold text-white">
                  Encryption Lab
                </h2>
                <p className="text-gray-500 text-sm">Choose algorithm and process your data</p>
              </div>
            </div>

            {/* Algorithm Selection */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-400 mb-2 font-[family-name:var(--font-orbitron)] tracking-wider uppercase text-xs">
                Algorithm
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {algorithms.map((algo) => (
                  <button
                    key={algo.id}
                    onClick={() => {
                      setAlgorithm(algo.id);
                      setKey('');
                      setResult('');
                      setError('');
                    }}
                    className={`p-3 rounded-lg border text-left transition-all duration-300 ${
                      algorithm === algo.id
                        ? 'border-[#00f0ff] bg-[rgba(0,240,255,0.1)] neon-glow-blue'
                        : 'border-[rgba(255,255,255,0.05)] bg-[rgba(255,255,255,0.02)] hover:border-[rgba(0,240,255,0.2)] hover:bg-[rgba(0,240,255,0.03)]'
                    }`}
                  >
                    <algo.icon className={`w-4 h-4 mb-1 ${algorithm === algo.id ? 'text-[#00f0ff]' : 'text-gray-600'}`} />
                    <div className={`text-xs font-semibold ${algorithm === algo.id ? 'text-[#00f0ff]' : 'text-gray-400'}`}>
                      {algo.name}
                    </div>
                    <div className="text-[10px] text-gray-600 mt-0.5 hidden sm:block">{algo.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Text Input */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-400 mb-2 font-[family-name:var(--font-orbitron)] tracking-wider uppercase text-xs">
                Input Text
              </label>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Enter text to encrypt or decrypt..."
                className="cyber-input w-full h-32 p-4 resize-none text-sm"
              />
            </div>

            {/* Key Input */}
            {!isSha256 && (
              <div className="mb-5">
                <label className="block text-sm font-medium text-gray-400 mb-2 font-[family-name:var(--font-orbitron)] tracking-wider uppercase text-xs">
                  <Key className="w-3 h-3 inline mr-1" />
                  {selectedAlgo.keyLabel || 'Key'}
                </label>
                {isRsa ? (
                  <textarea
                    value={key}
                    onChange={(e) => setKey(e.target.value)}
                    placeholder={selectedAlgo.keyPlaceholder}
                    className="cyber-input w-full h-20 p-4 resize-none text-xs font-mono"
                  />
                ) : (
                  <input
                    type={algorithm === 'aes' ? 'password' : 'text'}
                    value={key}
                    onChange={(e) => setKey(e.target.value)}
                    placeholder={selectedAlgo.keyPlaceholder}
                    className="cyber-input w-full p-3 text-sm"
                  />
                )}
              </div>
            )}

            {/* Error Message */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-5 overflow-hidden"
                >
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-[rgba(255,50,50,0.1)] border border-[rgba(255,50,50,0.3)] text-red-400 text-sm">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    {error}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 mb-6">
              <button
                onClick={() => handleSubmit('encrypt')}
                disabled={loading}
                className="btn-neon-green px-6 py-2.5 rounded-lg font-[family-name:var(--font-orbitron)] text-xs font-semibold tracking-wider uppercase flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
                Encrypt
              </button>

              {!isSha256 && (
                <button
                  onClick={() => handleSubmit('decrypt')}
                  disabled={loading}
                  className="btn-neon-blue px-6 py-2.5 rounded-lg font-[family-name:var(--font-orbitron)] text-xs font-semibold tracking-wider uppercase flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Unlock className="w-4 h-4" />
                  )}
                  Decrypt
                </button>
              )}

              {isSha256 && (
                <button
                  onClick={() => handleSubmit('encrypt')}
                  disabled={loading}
                  className="btn-neon-purple px-6 py-2.5 rounded-lg font-[family-name:var(--font-orbitron)] text-xs font-semibold tracking-wider uppercase flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Hash className="w-4 h-4" />
                  )}
                  Generate Hash
                </button>
              )}

              <button
                onClick={handleReset}
                className="px-4 py-2.5 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-[rgba(255,255,255,0.05)] transition-all text-xs font-[family-name:var(--font-orbitron)] tracking-wider uppercase flex items-center gap-2 border border-[rgba(255,255,255,0.05)]"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </button>
            </div>

            {/* Result */}
            <AnimatePresence>
              {result && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="border-t border-[rgba(0,240,255,0.1)] pt-5">
                    <div className="flex items-center justify-between mb-3">
                      <label className="text-sm font-medium text-gray-400 font-[family-name:var(--font-orbitron)] tracking-wider uppercase text-xs">
                        Result
                      </label>
                      <button
                        onClick={handleCopy}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border border-[rgba(0,240,255,0.2)] text-[#00f0ff] hover:bg-[rgba(0,240,255,0.1)] transition-all"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3 h-3" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                    <div className="bg-[rgba(0,0,0,0.4)] border border-[rgba(0,240,255,0.1)] rounded-lg p-4 max-h-48 overflow-y-auto">
                      <p className="text-[#00ff41] text-sm font-mono break-all whitespace-pre-wrap">{result}</p>
                    </div>

                    {/* RSA Keys */}
                    {isRsa && (rsaPublicKey || rsaPrivateKey) && (
                      <div className="mt-4">
                        <button
                          onClick={() => setShowKeys(!showKeys)}
                          className="flex items-center gap-2 text-xs text-[#b000ff] hover:text-[#c444ff] transition-colors font-[family-name:var(--font-orbitron)] tracking-wider"
                        >
                          {showKeys ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          RSA Key Pair
                        </button>
                        <AnimatePresence>
                          {showKeys && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              {rsaPublicKey && (
                                <div className="mt-3">
                                  <label className="text-[10px] text-gray-500 uppercase tracking-wider font-[family-name:var(--font-orbitron)]">Public Key</label>
                                  <div className="bg-[rgba(0,0,0,0.4)] border border-[rgba(176,0,255,0.1)] rounded-lg p-3 mt-1 max-h-32 overflow-y-auto">
                                    <p className="text-[#b000ff] text-[10px] font-mono break-all">{rsaPublicKey}</p>
                                  </div>
                                </div>
                              )}
                              {rsaPrivateKey && (
                                <div className="mt-3">
                                  <label className="text-[10px] text-gray-500 uppercase tracking-wider font-[family-name:var(--font-orbitron)]">Private Key</label>
                                  <div className="bg-[rgba(0,0,0,0.4)] border border-[rgba(0,255,65,0.1)] rounded-lg p-3 mt-1 max-h-32 overflow-y-auto">
                                    <p className="text-[#00ff41] text-[10px] font-mono break-all">{rsaPrivateKey}</p>
                                  </div>
                                </div>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
