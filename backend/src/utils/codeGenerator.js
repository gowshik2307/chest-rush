import crypto from 'crypto';

// Excludes ambiguous characters O/0, I/1
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a unique 6-character uppercase alphanumeric invitation code (e.g. CR7X92).
 */
export function generateRoomCode(existingCodes = new Set(), length = 6) {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    const bytes = crypto.randomBytes(length);
    for (let i = 0; i < length; i++) {
      code += ALPHABET[bytes[i] % ALPHABET.length];
    }
    if (!existingCodes.has(code)) {
      return code;
    }
  }
  throw new Error('Failed to generate a unique room code.');
}

export function generateId(prefix = 'usr') {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}
