/**
 * Vigenère Cipher implementation
 * Uses a keyword to shift each alphabetic character.
 * Key repeats to match text length; only alpha characters are shifted.
 * Non-alphabetic characters are left unchanged.
 * Key must contain only alphabetic characters.
 */

function charToShift(char: string): number {
  const code = char.toUpperCase().charCodeAt(0);
  return code - 65;
}

export function encrypt(text: string, key: string): string {
  if (!/^[a-zA-Z]+$/.test(key)) {
    throw new Error('Key must contain only alphabetic characters');
  }

  const keyUpper = key.toUpperCase();
  let keyIndex = 0;

  return text
    .split('')
    .map((char) => {
      const code = char.charCodeAt(0);

      // Uppercase A-Z
      if (code >= 65 && code <= 90) {
        const shift = charToShift(keyUpper[keyIndex % keyUpper.length]);
        keyIndex++;
        return String.fromCharCode(((code - 65 + shift) % 26) + 65);
      }

      // Lowercase a-z
      if (code >= 97 && code <= 122) {
        const shift = charToShift(keyUpper[keyIndex % keyUpper.length]);
        keyIndex++;
        return String.fromCharCode(((code - 97 + shift) % 26) + 97);
      }

      // Non-alpha — leave unchanged, don't advance key
      return char;
    })
    .join('');
}

export function decrypt(text: string, key: string): string {
  if (!/^[a-zA-Z]+$/.test(key)) {
    throw new Error('Key must contain only alphabetic characters');
  }

  const keyUpper = key.toUpperCase();
  let keyIndex = 0;

  return text
    .split('')
    .map((char) => {
      const code = char.charCodeAt(0);

      // Uppercase A-Z
      if (code >= 65 && code <= 90) {
        const shift = charToShift(keyUpper[keyIndex % keyUpper.length]);
        keyIndex++;
        return String.fromCharCode(((code - 65 - shift + 26) % 26) + 65);
      }

      // Lowercase a-z
      if (code >= 97 && code <= 122) {
        const shift = charToShift(keyUpper[keyIndex % keyUpper.length]);
        keyIndex++;
        return String.fromCharCode(((code - 97 - shift + 26) % 26) + 97);
      }

      // Non-alpha — leave unchanged, don't advance key
      return char;
    })
    .join('');
}
