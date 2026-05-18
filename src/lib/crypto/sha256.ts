/**
 * SHA-256 Hash implementation
 * One-way hash function — no decrypt available.
 * Returns hex digest.
 */

import { createHash } from 'crypto';

export function hash(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}
