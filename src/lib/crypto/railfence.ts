/**
 * Rail Fence Cipher implementation
 * Writes text in a zigzag pattern across N rails, then reads row by row.
 * Rails must be >= 2.
 */

export function encrypt(text: string, rails: number): string {
  if (rails < 2) {
    throw new Error('Number of rails must be at least 2');
  }

  if (text.length === 0) {
    return '';
  }

  const effectiveRails = Math.min(rails, text.length);
  const fence: string[][] = Array.from({ length: effectiveRails }, () => []);

  let rail = 0;
  let direction = 1; // 1 = down, -1 = up

  for (const char of text) {
    fence[rail].push(char);

    // Change direction at the top or bottom rail
    if (rail === 0) {
      direction = 1;
    } else if (rail === effectiveRails - 1) {
      direction = -1;
    }

    rail += direction;
  }

  // Read row by row
  return fence.flat().join('');
}

export function decrypt(text: string, rails: number): string {
  if (rails < 2) {
    throw new Error('Number of rails must be at least 2');
  }

  if (text.length === 0) {
    return '';
  }

  const n = text.length;
  const effectiveRails = Math.min(rails, n);

  // Determine the length of each rail
  const railLengths: number[] = new Array(effectiveRails).fill(0);
  let rail = 0;
  let direction = 1;

  for (let i = 0; i < n; i++) {
    railLengths[rail]++;

    if (rail === 0) {
      direction = 1;
    } else if (rail === effectiveRails - 1) {
      direction = -1;
    }

    rail += direction;
  }

  // Fill the rails with characters from the ciphertext
  const fence: string[][] = Array.from({ length: effectiveRails }, () => []);
  let index = 0;

  for (let r = 0; r < effectiveRails; r++) {
    for (let j = 0; j < railLengths[r]; j++) {
      fence[r].push(text[index++]);
    }
  }

  // Read in zigzag order
  const result: string[] = [];
  const railIndices: number[] = new Array(effectiveRails).fill(0);
  rail = 0;
  direction = 1;

  for (let i = 0; i < n; i++) {
    result.push(fence[rail][railIndices[rail]++]);

    if (rail === 0) {
      direction = 1;
    } else if (rail === effectiveRails - 1) {
      direction = -1;
    }

    rail += direction;
  }

  return result.join('');
}
