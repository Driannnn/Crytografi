/**
 * Caesar Cipher implementation
 * Shifts each alphabetic character by a fixed number of positions.
 * Non-alphabetic characters are left unchanged.
 * Wraps around A-Z and a-z.
 */

function shiftChar(char: string, shift: number): string {
  const code = char.charCodeAt(0);

  // Uppercase A-Z
  if (code >= 65 && code <= 90) {
    return String.fromCharCode(((code - 65 + shift + 26) % 26) + 65);
  }

  // Lowercase a-z
  if (code >= 97 && code <= 122) {
    return String.fromCharCode(((code - 97 + shift + 26) % 26) + 97);
  }

  // Non-alpha character — leave unchanged
  return char;
}

export function encrypt(text: string, shift: number): string {
  const normalizedShift = ((shift % 26) + 26) % 26;
  return text
    .split('')
    .map((char) => shiftChar(char, normalizedShift))
    .join('');
}

export function decrypt(text: string, shift: number): string {
  const normalizedShift = ((shift % 26) + 26) % 26;
  return text
    .split('')
    .map((char) => shiftChar(char, -normalizedShift))
    .join('');
}
