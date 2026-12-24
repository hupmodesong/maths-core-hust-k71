export const EPS = 1e-9

export function isZero(x: number, eps = EPS): boolean {
  return Math.abs(x) <= eps
}

export function clampFinite(
  value: number,
  maxAbs = 1e4,
  fallback = 0,
): number {
  if (!Number.isFinite(value)) return fallback
  if (value > maxAbs) return maxAbs
  if (value < -maxAbs) return -maxAbs
  return value
}

export function fmtNum(value: number, digits = 3): string {
  if (!Number.isFinite(value)) return 'NaN'
  const clean = Math.abs(value) < EPS ? 0 : value
  return clean.toFixed(digits)
}

/** Deterministic Mulberry32 PRNG for reproducible Monte Carlo / CLT / GA experiments. */
export function createRng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
