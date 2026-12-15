/**
 * Generates a fair integer dice result between 1 and 6 inclusive.
 * Accepts an optional RNG returning [0, 1) for deterministic testing.
 */
export function rollDiceValue(rng = null) {
  if (typeof rng === 'function') {
    const val = rng();
    return Math.min(6, Math.max(1, Math.floor(val * 6) + 1));
  }

  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    // Rejection sampling to avoid modulo bias
    const maxUnbiased = Math.floor(0xffffffff / 6) * 6;
    let rand;
    do {
      globalThis.crypto.getRandomValues(buf);
      rand = buf[0];
    } while (rand >= maxUnbiased);
    return (rand % 6) + 1;
  }

  return Math.floor(Math.random() * 6) + 1;
}
