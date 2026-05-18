import { NextRequest, NextResponse } from 'next/server';
import { encrypt, decrypt, AlgorithmType } from '@/lib/crypto';
import { db } from '@/lib/db';

const VALID_ALGORITHMS: AlgorithmType[] = ['caesar', 'vigenere', 'railfence', 'aes', 'rsa', 'sha256'];
const ALGORITHMS_REQUIRING_KEY: AlgorithmType[] = ['caesar', 'vigenere', 'railfence', 'aes'];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { text, algorithm, action, key } = body;

    // Validate text
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'Text is required' },
        { status: 400 }
      );
    }

    // Validate algorithm
    if (!algorithm || !VALID_ALGORITHMS.includes(algorithm)) {
      return NextResponse.json(
        { success: false, error: `Algorithm must be one of: ${VALID_ALGORITHMS.join(', ')}` },
        { status: 400 }
      );
    }

    // Validate action
    if (!action || (action !== 'encrypt' && action !== 'decrypt')) {
      return NextResponse.json(
        { success: false, error: 'Action must be "encrypt" or "decrypt"' },
        { status: 400 }
      );
    }

    // SHA-256 only supports encrypt (hash)
    if (algorithm === 'sha256' && action === 'decrypt') {
      return NextResponse.json(
        { success: false, error: 'SHA-256 is a one-way hash function and cannot be decrypted' },
        { status: 400 }
      );
    }

    // Validate key for algorithms that require it
    const keyString = key ?? '';
    if (action === 'encrypt' && ALGORITHMS_REQUIRING_KEY.includes(algorithm) && !keyString) {
      return NextResponse.json(
        { success: false, error: `Key is required for ${algorithm} encryption` },
        { status: 400 }
      );
    }

    if (action === 'decrypt' && algorithm !== 'rsa' && !keyString) {
      return NextResponse.json(
        { success: false, error: `Key is required for ${algorithm} decryption` },
        { status: 400 }
      );
    }

    if (action === 'decrypt' && algorithm === 'rsa' && !keyString) {
      return NextResponse.json(
        { success: false, error: 'Private key is required for RSA decryption' },
        { status: 400 }
      );
    }

    // Execute the crypto operation
    let result;
    try {
      if (action === 'encrypt') {
        result = encrypt(text, algorithm as AlgorithmType, keyString);
      } else {
        result = decrypt(text, algorithm as AlgorithmType, keyString);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Encryption/decryption failed';
      return NextResponse.json(
        { success: false, error: message },
        { status: 400 }
      );
    }

    // Save to history
    try {
      await db.historyEncrypt.create({
        data: {
          plainText: text,
          encryptedText: result.result,
          algorithm,
          action,
          key: keyString || null,
        },
      });
    } catch {
      // Don't fail the request if history save fails
      console.error('Failed to save history record');
    }

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid request body' },
      { status: 400 }
    );
  }
}
