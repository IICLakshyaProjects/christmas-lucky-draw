/**
 * Fair, unbiased random selection using the browser's cryptographically
 * secure random generator (crypto.getRandomValues), not Math.random().
 */

/** Uniform random integer in [0, max) using rejection sampling (no modulo bias). */
export function secureRandomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0) throw new Error("max must be a positive integer");
  const range = 0x100000000; // 2^32
  const limit = range - (range % max);
  const buf = new Uint32Array(1);
  let x: number;
  do {
    crypto.getRandomValues(buf);
    x = buf[0];
  } while (x >= limit);
  return x % max;
}

/** Pick `count` distinct items uniformly at random (partial Fisher–Yates shuffle). */
export function pickWinners<T>(items: T[], count: number): T[] {
  const arr = items.slice();
  const n = Math.min(count, arr.length);
  for (let i = 0; i < n; i++) {
    const j = i + secureRandomInt(arr.length - i);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, n);
}

/**
 * Pick up to `count` winners one after another, the way a physical draw works:
 * each pick is uniform among the items still allowed, and after each pick every
 * item sharing its group (e.g. business unit) is removed. A null group means
 * "no group" and never blocks anyone.
 */
export function pickWinnersDistinct<T>(items: T[], count: number, group: (t: T) => string | null): T[] {
  let pool = items.slice();
  const out: T[] = [];
  while (out.length < count && pool.length) {
    const w = pool[secureRandomInt(pool.length)];
    out.push(w);
    const g = group(w);
    pool = pool.filter((p) => p !== w && (g === null || group(p) !== g));
  }
  return out;
}
