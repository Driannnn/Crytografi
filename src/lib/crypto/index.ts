/**
 * Unified Crypto Interface
 * Routes encrypt/decrypt calls to the correct algorithm module.
 */

export type AlgorithmType = 'caesar' | 'vigenere' | 'railfence' | 'aes' | 'des' | 'sha256';

export interface CryptoResult {
  result: string;
  algorithm: AlgorithmType;
  action: 'encrypt' | 'decrypt' | 'hash';
  key?: string;
}

// Import algorithm modules
import * as caesar from './caesar';
import * as vigenere from './vigenere';
import * as railfence from './railfence';
import * as aes from './aes';
import * as des from './des';
import * as sha256 from './sha256';

// Re-export individual modules for direct use
export { caesar, vigenere, railfence, aes, des, sha256 };

export function encrypt(text: string, algorithm: AlgorithmType, key: string): CryptoResult {
  const baseResult: Omit<CryptoResult, 'result'> = {
    algorithm,
    action: algorithm === 'sha256' ? 'hash' : 'encrypt',
  };

  switch (algorithm) {
    case 'caesar': {
      const shift = parseInt(key, 10);
      if (isNaN(shift)) {
        throw new Error('Caesar cipher key must be a valid number');
      }
      return {
        ...baseResult,
        result: caesar.encrypt(text, shift),
        key,
      };
    }

    case 'vigenere': {
      if (!key || !/^[a-zA-Z]+$/.test(key)) {
        throw new Error('Vigenère cipher key must contain only alphabetic characters');
      }
      return {
        ...baseResult,
        result: vigenere.encrypt(text, key),
        key,
      };
    }

    case 'railfence': {
      const rails = parseInt(key, 10);
      if (isNaN(rails) || rails < 2) {
        throw new Error('Rail Fence cipher key must be a number >= 2');
      }
      return {
        ...baseResult,
        result: railfence.encrypt(text, rails),
        key,
      };
    }

    case 'aes': {
      if (!key || key.length < 1) {
        throw new Error('AES encryption key must be at least 1 character');
      }
      return {
        ...baseResult,
        result: aes.encrypt(text, key),
        key,
      };
    }

    case 'des': {
      if (!key || key.length < 1) {
        throw new Error('DES encryption key must be at least 1 character');
      }
      return {
        ...baseResult,
        result: des.encrypt(text, key),
        key,
      };
    }

    case 'sha256': {
      return {
        ...baseResult,
        result: sha256.hash(text),
      };
    }

    default: {
      const exhaustive: never = algorithm;
      throw new Error(`Unknown algorithm: ${exhaustive}`);
    }
  }
}

export function decrypt(text: string, algorithm: AlgorithmType, key: string): CryptoResult {
  const baseResult: Omit<CryptoResult, 'result'> = {
    algorithm,
    action: 'decrypt',
  };

  switch (algorithm) {
    case 'caesar': {
      const shift = parseInt(key, 10);
      if (isNaN(shift)) {
        throw new Error('Caesar cipher key must be a valid number');
      }
      return {
        ...baseResult,
        result: caesar.decrypt(text, shift),
        key,
      };
    }

    case 'vigenere': {
      if (!key || !/^[a-zA-Z]+$/.test(key)) {
        throw new Error('Vigenère cipher key must contain only alphabetic characters');
      }
      return {
        ...baseResult,
        result: vigenere.decrypt(text, key),
        key,
      };
    }

    case 'railfence': {
      const rails = parseInt(key, 10);
      if (isNaN(rails) || rails < 2) {
        throw new Error('Rail Fence cipher key must be a number >= 2');
      }
      return {
        ...baseResult,
        result: railfence.decrypt(text, rails),
        key,
      };
    }

    case 'aes': {
      if (!key || key.length < 1) {
        throw new Error('AES decryption key must be at least 1 character');
      }
      return {
        ...baseResult,
        result: aes.decrypt(text, key),
        key,
      };
    }

    case 'des': {
      if (!key || key.length < 1) {
        throw new Error('DES decryption key must be at least 1 character');
      }
      return {
        ...baseResult,
        result: des.decrypt(text, key),
        key,
      };
    }

    case 'sha256': {
      throw new Error('SHA-256 is a one-way hash function and cannot be decrypted');
    }

    default: {
      const exhaustive: never = algorithm;
      throw new Error(`Unknown algorithm: ${exhaustive}`);
    }
  }
}
