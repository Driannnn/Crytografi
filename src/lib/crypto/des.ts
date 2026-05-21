/**
 * DES Encryption (Triple-DES / 3DES-EDE) using Node.js crypto module.
 *
 * Implementation notes:
 * - Single DES (`des-cbc`) is considered broken (56-bit effective key, brute-forceable
 *   in hours on modern hardware) and on Node.js 17+ requires the OpenSSL legacy
 *   provider, which is not enabled by default. To stay compatible with the default
 *   Node.js build while still illustrating the DES family, this module uses
 *   Triple-DES in EDE mode with CBC chaining (`des-ede3-cbc`).
 * - 24-byte key derived from the user passphrase via SHA-256 (first 24 bytes).
 *   3DES uses three 8-byte sub-keys: K1, K2, K3 → C = E_K3(D_K2(E_K1(P))).
 * - 8-byte random IV per encryption, prepended to ciphertext as `iv_b64:cipher_b64`,
 *   mirroring the format used by [`src/lib/crypto/aes.ts`](src/lib/crypto/aes.ts).
 */

import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';

const ALGORITHM = 'des-ede3-cbc';
const KEY_LENGTH = 24; // 3DES key = 24 bytes
const IV_LENGTH = 8;   // DES block size = 8 bytes

function deriveKey(passphrase: string): Buffer {
  // SHA-256 returns 32 bytes; take the first 24 for 3DES.
  return createHash('sha256').update(passphrase).digest().subarray(0, KEY_LENGTH);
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

  // Prepend IV (Base64) to the ciphertext (Base64), separated by ':'.
  const ivBase64 = iv.toString('base64');
  return `${ivBase64}:${encrypted}`;
}

export function decrypt(encryptedBase64: string, key: string): string {
  if (!key || key.length < 1) {
    throw new Error('Key must be at least 1 character');
  }

  const derivedKey = deriveKey(key);

  const colonIndex = encryptedBase64.indexOf(':');
  if (colonIndex === -1) {
    throw new Error('Invalid encrypted format: IV separator not found');
  }

  const ivBase64 = encryptedBase64.substring(0, colonIndex);
  const encryptedData = encryptedBase64.substring(colonIndex + 1);

  const iv = Buffer.from(ivBase64, 'base64');
  if (iv.length !== IV_LENGTH) {
    throw new Error(`Invalid IV length: expected ${IV_LENGTH} bytes`);
  }

  const decipher = createDecipheriv(ALGORITHM, derivedKey, iv);

  let decrypted = decipher.update(encryptedData, 'base64', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}
