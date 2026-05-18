/**
 * AES-256-CBC Encryption using Node.js crypto module
 * Derives a 32-byte key from the user passphrase using SHA-256.
 * Generates a random 16-byte IV for each encryption, prepended to output.
 * Key must be at least 1 character.
 */

import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';

const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16;

function deriveKey(passphrase: string): Buffer {
  return createHash('sha256').update(passphrase).digest();
}

export function encrypt(text: string, key: string): string {
  if (!key || key.length < 1) {
    throw new Error('Key must be at least 1 character');
  }

  const derivedKey = deriveKey(key);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, derivedKey, iv);

  let encrypted = cipher.update(text, 'utf8', 'base64');
  encrypted += cipher.final('base64');

  // Prepend IV to the encrypted data (IV is needed for decryption)
  const ivBase64 = iv.toString('base64');
  return `${ivBase64}:${encrypted}`;
}

export function decrypt(encryptedBase64: string, key: string): string {
  if (!key || key.length < 1) {
    throw new Error('Key must be at least 1 character');
  }

  const derivedKey = deriveKey(key);

  // Split IV and encrypted data
  const colonIndex = encryptedBase64.indexOf(':');
  if (colonIndex === -1) {
    throw new Error('Invalid encrypted format: IV separator not found');
  }

  const ivBase64 = encryptedBase64.substring(0, colonIndex);
  const encryptedData = encryptedBase64.substring(colonIndex + 1);

  const iv = Buffer.from(ivBase64, 'base64');
  const decipher = createDecipheriv(ALGORITHM, derivedKey, iv);

  let decrypted = decipher.update(encryptedData, 'base64', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}
