/**
 * RSA Encryption using Node.js crypto module
 * Generates 2048-bit RSA key pairs.
 * Key input should be public/private key in PEM format.
 * If key is empty or "generate", auto-generate a keypair.
 */

import {
  constants,
  generateKeyPairSync,
  publicEncrypt,
  privateDecrypt,
} from 'crypto';

export interface RSAKeyPair {
  publicKey: string;
  privateKey: string;
}

export function generateKeyPair(): RSAKeyPair {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: {
      type: 'spki',
      format: 'pem',
    },
    privateKeyEncoding: {
      type: 'pkcs8',
      format: 'pem',
    },
  });

  return {
    publicKey,
    privateKey,
  };
}

export function encrypt(text: string, publicKey: string): string {
  if (!publicKey) {
    throw new Error('Public key is required for RSA encryption');
  }

  const buffer = Buffer.from(text, 'utf8');
  const encrypted = publicEncrypt(
    {
      key: publicKey,
      padding: constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    },
    buffer
  );

  return encrypted.toString('base64');
}

export function decrypt(encryptedBase64: string, privateKey: string): string {
  if (!privateKey) {
    throw new Error('Private key is required for RSA decryption');
  }

  const buffer = Buffer.from(encryptedBase64, 'base64');
  const decrypted = privateDecrypt(
    {
      key: privateKey,
      padding: constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    },
    buffer
  );

  return decrypted.toString('utf8');
}
